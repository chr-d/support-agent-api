const secret = process.env.JWT_SECRET;

if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
  throw new Error("JWT_SECRET must be a 32-byte hexadecimal secret");
}

export const jwtSecret = Buffer.from(secret, "hex");

export const jwtIssuer = "cloudbox";
export const jwtAudience = "support-agent-api";
