import { randomUUID } from "node:crypto";
import QRCode from "./vendor/qr/index.js";
import QRErrorCorrectLevel from "./vendor/qr/QRErrorCorrectLevel.js";

// This test artifact is deliberately not a payment URI, transaction, or entitlement.
export function createTestQr(plan, now=Date.now()){
  if(!plan||plan.id==="free"||!Number.isSafeInteger(plan.quotedPaise)||plan.quotedPaise<=0)throw Error("Invalid test QR plan.");
  const reference=randomUUID();
  const expiresAt=now+5*60*1000;
  const payload=["SUMMITS TEST ONLY - DO NOT PAY","REF "+reference,"PLAN "+plan.id,"INR "+(plan.quotedPaise/100).toFixed(2),"EXPIRES "+new Date(expiresAt).toISOString()].join("\n");
  const qr=new QRCode(-1,QRErrorCorrectLevel.M);
  qr.addData(payload);
  qr.make();
  return {mode:"test",reference,planId:plan.id,planName:plan.name,amountPaise:plan.quotedPaise,currency:"INR",expiresAt,matrix:qr.modules.map(row=>row.map(bit=>bit?1:0).join(""))};
}
