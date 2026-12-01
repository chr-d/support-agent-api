import { SignJWT } from "jose";
import { z } from "zod";
import { jwtSecret, jwtIssuer, jwtAudience } from "../src/config/auth.ts";

if (process.env.NODE_ENV !== "development") {
  throw new Error("Token generation is only available in development");
}

const subject = z.uuid().parse(process.argv[2]);

const token = await new SignJWT({})
  .setProtectedHeader({
    alg: "HS256",
    typ: "JWT",
  })
  .setSubject(subject)
  .setIssuer(jwtIssuer)
  .setAudience(jwtAudience)
  .setIssuedAt()
  .setExpirationTime("15m")
  .sign(jwtSecret);

console.log(token);
