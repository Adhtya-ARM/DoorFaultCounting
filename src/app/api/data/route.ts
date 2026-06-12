import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const jsonPath = path.join(process.cwd(), "src", "app", "data2.json");

    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json({ error: "data2.json not found" }, { status: 404 });
    }

    const fileContent = fs.readFileSync(jsonPath, "utf-8");
    const jsonData = JSON.parse(fileContent);

    return NextResponse.json(jsonData);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load data2.json" },
      { status: 500 }
    );
  }
}
