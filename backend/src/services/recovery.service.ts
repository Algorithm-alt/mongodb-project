import { createHmac, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { ObjectId } from 'mongodb';
import { getDb } from '../database/mongo.js';
import { AppError } from '../middleware/error.js';
import { config } from '../config/env.js';
import { authKey, hour, minute, securityEvent, throttle } from './auth-limits.js';
import { changedMail, resetMail, type Mailer } from './mail.js';
import { hashPassword } from './password.js';

type Challenge = {
  _id:string; userId:ObjectId; issuedAt:Date; expiresAt:Date; resendAvailableAt:Date;
  status:'pending'|'active'|'failed'|'locked'|'verified'|'used'|'superseded';
  failedAttempts:number; codeDigest?:string; resetTokenDigest?:string; resetTokenExpiresAt?:Date; usedAt?:Date;
};
const challenges = () => getDb().collection<Challenge>('passwordRecovery');
const invalidCode = () => new AppError(400,'INVALID_CODE','The code is invalid or expired. Use the latest code or request a new one.');
const invalidGrant = () => new AppError(400,'INVALID_RESET','This reset has expired or is no longer valid. Request a new code.');
const unavailable = () => new AppError(503,'RECOVERY_UNAVAILABLE','Password recovery is temporarily unavailable. Please contact your administrator.');

function digest(...parts:string[]) {
  const secret = process.env.PASSWORD_RESET_HMAC_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32 || secret === config.jwtSecret) throw unavailable();
  return createHmac('sha256',secret).update(JSON.stringify(parts)).digest('hex');
}

async function deliver(mail:Mailer, email:string, name:string, challenge:Challenge, code:string) {
  let accepted = false;
  try {
    await mail(resetMail(email,name,code));
    accepted = true;
  } catch { /* SMTP errors can contain message contents. */ }
  const result = await challenges().updateOne({ _id:challenge._id, status:'pending', expiresAt:{$gt:new Date()} },
    accepted ? { $set:{status:'active'} } : { $set:{status:'failed'}, $unset:{codeDigest:''} });
  if (result.modifiedCount) await securityEvent(accepted ? 'reset.provider_accepted' : 'reset.delivery_failed',authKey('recovery',email));
}

export async function issueCode(email:string, mail?:Mailer) {
  if (!mail) throw unavailable();
  const start = performance.now();
  const users = getDb().collection('users');
  const user = await users.findOne({email,isActive:true},{projection:{ name:1, tokenVersion:1, recoveryId:1 }});
  const decoy = new ObjectId(digest('ineligible',email).slice(0,24));
  const userId = user?._id ?? decoy;
  const id = String(userId);
  const challengeId = randomUUID();
  const { issuedAt } = await throttle('recovery.issue',id,5,hour,{cooldown:minute});
  const expiresAt = new Date(+issuedAt + 15*minute);
  const resendAvailableAt = new Date(+issuedAt + minute);
  const records = challenges();
  let code:string, tag:string;
  do {
    code = randomInt(1_000_000).toString().padStart(6,'0');
    tag = digest('nonreuse',id,code);
  } while (await users.findOne({ _id:userId, recoveryTags:tag },{projection:{_id:1}}));
  const challenge:Challenge = { _id:challengeId, userId, issuedAt, expiresAt, resendAvailableAt,
    failedAttempts:0, status:'pending', codeDigest:digest('otp',id,challengeId,code) };
  await records.insertOne(challenge);
  const activated = await users.findOneAndUpdate({ _id:userId, email, isActive:true,
    recoveryTags:{$ne:tag} },
    { $set:{recoveryId:challengeId}, $addToSet:{recoveryTags:tag} });
  if (user && activated?.recoveryId) {
    await records.updateOne({_id:activated.recoveryId, userId},{$set:{status:'superseded'},$unset:{codeDigest:'',resetTokenDigest:'',resetTokenExpiresAt:''}});
  }
  await securityEvent('reset.requested',authKey('recovery',email));
  if (config.nodeEnv !== 'test') await delay(Math.max(0, 200 - (performance.now()-start)));
  if (user && activated) {
    const send = () => deliver(mail,email,user.name,challenge,code);
    if (config.nodeEnv === 'test') await send();
    else setImmediate(() => { void send().catch(() => console.error('Recovery dispatch failed')); });
  }
  return {message:'If an eligible account exists, password recovery instructions will be sent.',
    challengeId, issuedAt, expiresAt, resendAvailableAt, serverTime:new Date()};
}

export async function verifyCode(email:string, challengeId:string, code:string) {
  const users = getDb().collection('users');
  const user = await users.findOne({email,isActive:true},{projection:{recoveryId:1}});
  const id = user ? String(user._id) : digest('ineligible',email).slice(0,24);
  await throttle('recovery.verify',id,15,hour);
  const now = new Date();
  const token = randomBytes(32).toString('base64url');
  const authDigest = digest('grant',id,challengeId,token);
  const correct = { $eq:['$codeDigest',digest('otp',id,challengeId,code)] };
  const record = await challenges().findOneAndUpdate({
    _id:challengeId, userId:new ObjectId(id), status:'active', expiresAt:{$gt:now}, failedAttempts:{$lt:5},
  }, [{ $set:{
    failedAttempts:{$cond:[correct,'$failedAttempts',{$add:['$failedAttempts',1]}]},
    status:{$cond:[correct,'verified',{$cond:[{$gte:['$failedAttempts',4]},'locked','active']}]},
    codeDigest:{$cond:[{$or:[correct,{$gte:['$failedAttempts',4]}]},'$$REMOVE','$codeDigest']},
    usedAt:{$cond:[correct,now,'$$REMOVE']},
    resetTokenDigest:{$cond:[correct,authDigest,'$$REMOVE']},
    resetTokenExpiresAt:{$cond:[correct,{$min:['$expiresAt',new Date(+now+5*minute)]},'$$REMOVE']},
  }}], {returnDocument:'after'});
  if (!record || record.status !== 'verified' || !user || !await users.findOne({_id:user._id,email,isActive:true,recoveryId:challengeId},{projection:{_id:1}})) {
    await securityEvent('reset.verification_failed',authKey('recovery',email));
    throw invalidCode();
  }
  return { resetToken:token, resetTokenExpiresAt:record.resetTokenExpiresAt, serverTime:new Date() };
}

export async function resetPassword(email:string, challengeId:string, resetToken:string, password:string, mail?:Mailer) {
  if (!mail) throw unavailable();
  const users = getDb().collection('users');
  const user = await users.findOne({email,isActive:true,recoveryId:challengeId},{projection:{name:1}});
  if (!user) throw invalidGrant();
  const record = await challenges().findOne({ _id:challengeId, userId:user._id, status:'verified',
    resetTokenDigest:digest('grant',String(user._id),challengeId,resetToken), resetTokenExpiresAt:{$gt:new Date()} });
  if (!record?.resetTokenExpiresAt) throw invalidGrant();
  const passwordHash = await hashPassword(password);
  const now = new Date();
  if (record.resetTokenExpiresAt <= now) throw invalidGrant();
  const changed = await users.updateOne({ _id:user._id, email, isActive:true, recoveryId:challengeId,
    $expr:{ $gt:[record.resetTokenExpiresAt,'$$NOW'] } }, {
    $set:{passwordHash,updatedAt:now}, $unset:{recoveryId:''}, $inc:{tokenVersion:1},
  });
  if (!changed.modifiedCount) throw invalidGrant();
  const key = authKey('recovery',email);
  await challenges().updateOne({_id:challengeId},{$set:{status:'used'},$unset:{resetTokenDigest:''}});
  await securityEvent('password.reset',key);
  try { await mail(changedMail(email,user.name,now)); }
  catch { await securityEvent('reset.confirmation_failed',key); }
  return {changed:true};
}
