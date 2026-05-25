import { NextResponse } from "next/server";
import { getDashboard } from "@/lib/repository";

export async function GET() {
  return NextResponse.json(getDashboard());
}