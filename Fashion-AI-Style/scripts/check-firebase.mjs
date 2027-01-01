import { readFileSync } from "node:fs";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

// Read-only checks. Never print credentials, tokens or user records.
const projectId = process.env.FIREBASE_PROJECT_ID || "genfashionai-979d0";
let credential;
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const key = raw || file ? JSON.parse(raw || readFileSync(file, "utf8")) : null;
  credential = key ? cert(key) : applicationDefault();
  console.log("Target project:", projectId);
  if (key) console.log("Credential project:", key.project_id);
  await credential.getAccessToken();
  console.log("Google OAuth: OK");
} catch (error) {
  const message = String(error?.message || "");
  console.error("Google OAuth: FAILED", /short.lived|reasonable timeframe|iat|clock/i.test(message)
    ? "(check Windows date and time synchronization)" : "(check service account credentials)");
  process.exit(1);
}

const app = initializeApp({ credential, projectId });
for (const [name, check] of [
  ["Firebase Auth", () => getAuth(app).listUsers(1)],
  ["Firestore read", () => getFirestore(app).doc("connection_checks/nonexistent").get()],
]) {
  try {
    await check();
    console.log(name + ": OK");
  } catch (error) {
    console.error(name + ": FAILED", error?.code ?? "unknown");
    const message = String(error?.message || "");
    if (/has not been used in project|is disabled/i.test(message)) {
      console.error("Cloud Firestore API is disabled on project " + projectId + ". Enable it at:");
      console.error("https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=" + projectId);
    } else if (error?.code === "auth/insufficient-permission" || error?.code === 7) {
      console.error("Grant the service account the required IAM roles on the target project.");
    }
    process.exitCode = 1;
  }
}
await getFirestore(app).terminate();
