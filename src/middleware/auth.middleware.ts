import type { RequestHandler } from "express";
import { jwtVerify, errors } from "jose";
import { z } from "zod";
import { jwtSecret, jwtIssuer, jwtAudience } from "../config/auth.ts";
import { getReviewer } from "../data/reviewers.ts";

export const requireReviewer: RequestHandler = async (req, res, next) => {
  const authorization = req.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    console.warn("[AUTH] Missing bearer token");

    res.set("WWW-Authenticate", "Bearer");

    res.status(401).json({
      error: "Authentication required",
    });

    return;
  }

  let subject: string;

  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: jwtIssuer,
      audience: jwtAudience,
      requiredClaims: ["sub", "iat", "exp"],
      maxTokenAge: "15m",
    });

    const parsed = z.uuid().safeParse(payload.sub);

    if (!parsed.success) {
      res.set("WWW-Authenticate", 'Bearer error="invalid_token"');

      res.status(401).json({
        error: "Invalid token subject",
      });

      return;
    }

    subject = parsed.data;
  } catch (error) {
    if (!(error instanceof errors.JOSEError)) {
      throw error;
    }

    console.warn("[AUTH] Token verification failed:", error.code);

    res.set("WWW-Authenticate", 'Bearer error="invalid_token"');

    res.status(401).json({
      error: "Invalid or expired token",
    });

    return;
  }

  const reviewer = await getReviewer(subject);

  if (!reviewer?.active) {
    console.warn("[AUTH] Reviewer access denied", {
      subject,
    });

    res.status(403).json({
      error: "Reviewer access required",
    });

    return;
  }

  res.locals.reviewerId = reviewer.id;

  console.log("[AUTH] Reviewer authorized", {
    reviewerId: reviewer.id,
  });

  next();
};
