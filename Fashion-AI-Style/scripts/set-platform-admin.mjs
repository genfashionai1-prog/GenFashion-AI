import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const projectId = "genfashionai-979d0";
const email = "genfashionai1@gmail.com";
if (process.argv[2] !== "--confirm" || process.argv.length !== 3) {
  console.error("Usage: node scripts/set-platform-admin.mjs --confirm");
  process.exit(1);
}
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const account = raw ? JSON.parse(raw) : null;
  const credential = account ? cert(account) : applicationDefault();
  initializeApp({ projectId, credential });
  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  if (user.email?.toLowerCase() !== email || !user.emailVerified || user.disabled) {
    throw new Error("The designated account must be verified and enabled.");
  }
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
  console.log("Admin claim granted for " + email + " in " + projectId + ". Sign out and sign in again.");
} catch (error) {
  console.error("Admin provisioning failed. Check server credentials, project access and the verified account.");
  console.error("Error code: " + (error?.code || "configuration-or-network"));
  process.exitCode = 1;
}
