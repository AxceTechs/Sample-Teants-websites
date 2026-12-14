"use client";
import { useState } from "react";
const std = ["Magazine", "Studio", "1 bedroom", "2 bedrooms"];
export function UnitType({ defaultValue = "" }: { defaultValue?: string }) {
  const [pick, setPick] = useState(defaultValue && !std.includes(defaultValue) ? "__custom" : defaultValue);
  return (
    <span className="grid gap-2">
      <select aria-label="Apartment type" value={pick} onChange={(e) => setPick(e.target.value)} className="field">
        <option value="">Type (optional)</option><option value="Magazine">Magazine (shop)</option><option value="Studio">Studio</option><option value="1 bedroom">1 bedroom</option><option value="2 bedrooms">2 bedrooms</option><option value="__custom">Custom…</option>
      </select>
      {pick === "__custom" ? <input name="unitType" maxLength={60} required defaultValue={std.includes(defaultValue) ? "" : defaultValue} placeholder="Type your own" aria-label="Custom apartment type" className="field" /> : <input type="hidden" name="unitType" value={pick} />}
    </span>
  );
}
