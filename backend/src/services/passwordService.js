import argon2 from "argon2";

const options = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const hashPassword = (plain) => argon2.hash(plain, options);
export const verifyPassword = (hash, plain) => argon2.verify(hash, plain).catch(() => false);
// Used to equalize timing when the email does not exist.
export const DUMMY_HASH = await argon2.hash("dummy-password-for-timing", options);
