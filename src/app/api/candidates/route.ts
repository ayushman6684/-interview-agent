import { NextResponse } from "next/server";
import { getAllCandidates } from "@/lib/data";

export const runtime = "nodejs";

export async function GET() {
  const candidates = getAllCandidates();
  return NextResponse.json({ candidates });
}
