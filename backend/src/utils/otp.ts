import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export interface GeneratedCode {
  plainCode: string; // Given once to administrator to send to client
  codeHash: string;  // Stored in database
  codeMask: string;  // Shown in admin table, e.g. "ALS-****58"
  expiresAt: Date;
}

/**
 * Generate a cryptographically secure 6-digit access code with prefix "ALS-"
 * Example: ALS-491823
 */
export async function generateAccessCode(expirationHours: number = 24): Promise<GeneratedCode> {
  const randomNum = crypto.randomInt(100000, 999999);
  const plainCode = `ALS-${randomNum}`;
  
  const salt = await bcrypt.genSalt(10);
  const codeHash = await bcrypt.hash(plainCode, salt);
  
  const lastTwo = plainCode.slice(-2);
  const codeMask = `ALS-****${lastTwo}`;
  
  const expiresAt = new Date(Date.now() + expirationHours * 60 * 60 * 1000);
  
  return {
    plainCode,
    codeHash,
    codeMask,
    expiresAt,
  };
}

/**
 * Verify a plain access code against its stored hash
 */
export async function verifyAccessCode(plainCode: string, codeHash: string): Promise<boolean> {
  // Normalize input (trim and ensure uppercase prefix)
  const normalized = plainCode.trim().toUpperCase();
  return bcrypt.compare(normalized, codeHash);
}
