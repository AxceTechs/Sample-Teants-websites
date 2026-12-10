"use client";
import { Printer } from "lucide-react";
export const Print = () => <button onClick={() => window.print()} className="btn btn-primary print:hidden"><Printer size={18} />Print or save as PDF</button>;
