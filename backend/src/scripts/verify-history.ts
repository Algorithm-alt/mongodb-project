import { closeDatabase, connectToDatabase } from "../database/mongo.js";
import { verifyHistory } from "./history.js";

try {
  console.log(JSON.stringify(await verifyHistory(await connectToDatabase()), null, 2));
} finally {
  await closeDatabase();
}
