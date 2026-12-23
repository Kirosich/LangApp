// Creates an extra LangApp user (see users/createUser.js for what the new
// DB contains):
//   docker exec -it langapp-app-1 node scripts/create-user.js <username> [password]
// Without a password, a random one is generated and printed once. Friends
// can also sign up themselves through an invite link (Обучение → Friends).
import crypto from 'node:crypto';
import { createUser } from '../users/createUser.js';

try {
  const [username, givenPassword] = process.argv.slice(2);
  const password = givenPassword || crypto.randomBytes(9).toString('base64url');
  const { dbFile, cards } = createUser(username, password);
  console.log(`Created user "${username}" -> data/${dbFile} (${cards} cards, all in backlog).`);
  if (!givenPassword) console.log(`Password (shown once): ${password}`);
} catch (err) {
  console.error('create-user FAILED:', err.message);
  process.exit(1);
}
