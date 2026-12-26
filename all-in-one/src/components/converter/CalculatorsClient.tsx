"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/i18n/routing";

const LENGTH_TO_M: Record<string, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  km: 1000,
  in: 0.0254,
  ft: 0.3048,
  yd: 0.9144,
  mi: 1609.344,
};

const WEIGHT_TO_KG: Record<string, number> = {
  mg: 0.000001,
  g: 0.001,
  kg: 1,
  t: 1000,
  oz: 0.0283495,
  lb: 0.45359237,
};

const AREA_TO_SQM: Record<string, number> = {
  "sq ft": 0.092903,
  "sq yd (gaj)": 0.836127,
  "sq m": 1,
  acre: 4046.856,
  hectare: 10000,
};

const DATA_TO_BYTES: Record<string, number> = {
  B: 1,
  KB: 1024,
  MB: 1024 ** 2,
  GB: 1024 ** 3,
  TB: 1024 ** 4,
};

export function CalculatorsClient({ locale }: { locale: Locale }) {
  const hi = locale === "hi";

  // Percentage calculator
  const [pctA, setPctA] = useState(18);
  const [pctB, setPctB] = useState(1500);
  const [marksObt, setMarksObt] = useState(432);
  const [marksTotal, setMarksTotal] = useState(500);

  // Age calculator
  const [dob, setDob] = useState("2000-01-15");
  const [refDate, setRefDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Unit converter
  const [unitGroup, setUnitGroup] = useState<"length" | "weight" | "temp" | "area" | "data">("length");
  const [unitVal, setUnitVal] = useState(10);
  const [fromUnit, setFromUnit] = useState("ft");
  const [toUnit, setToUnit] = useState("m");

  const unitMap = useMemo(() => {
    switch (unitGroup) {
      case "weight":
        return WEIGHT_TO_KG;
      case "area":
        return AREA_TO_SQM;
      case "data":
        return DATA_TO_BYTES;
      case "temp":
        return { C: 1, F: 1, K: 1 };
      default:
        return LENGTH_TO_M;
    }
  }, [unitGroup]);

  const unitKeys = Object.keys(unitMap);

  const unitResult = useMemo(() => {
    if (unitGroup === "temp") {
      let celsius = unitVal;
      if (fromUnit === "F") celsius = ((unitVal - 32) * 5) / 9;
      if (fromUnit === "K") celsius = unitVal - 273.15;
      if (toUnit === "F") return (celsius * 9) / 5 + 32;
      if (toUnit === "K") return celsius + 273.15;
      return celsius;
    }
    const f = unitMap[fromUnit] ?? unitMap[unitKeys[0]];
    const t = unitMap[toUnit] ?? unitMap[unitKeys[0]];
    return (unitVal * f) / t;
  }, [unitGroup, unitVal, fromUnit, toUnit, unitMap, unitKeys]);

  const ageResult = useMemo(() => {
    const start = new Date(`${dob}T00:00:00`);
    const end = new Date(`${refDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return null;
    }
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000);
    const nextBday = new Date(end.getFullYear(), start.getMonth(), start.getDate());
    if (nextBday < end) nextBday.setFullYear(end.getFullYear() + 1);
    const daysToNextBday = Math.ceil((nextBday.getTime() - end.getTime()) / 86_400_000);

    return { years, months, days, totalDays, daysToNextBday };
  }, [dob, refDate]);

  function switchGroup(next: "length" | "weight" | "temp" | "area" | "data") {
    setUnitGroup(next);
    const defaults: Record<typeof next, [string, string]> = {
      length: ["ft", "m"],
      weight: ["kg", "lb"],
      temp: ["C", "F"],
      area: ["sq yd (gaj)", "sq ft"],
      data: ["GB", "MB"],
    };
    setFromUnit(defaults[next][0]);
    setToUnit(defaults[next][1]);
  }

  return (
    <div className="space-y-8">
      {/* Percentage Calculator */}
      <section
        id="percentage-calculator"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "प्रतिशत कैलकुलेटर (Percentage Calculator)" : "Percentage Calculator"}
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "X% of Y निकालें" : "What is X% of Y?"}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={pctA}
                onChange={(e) => setPctA(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="text-xs text-slate-500">% of</span>
              <input
                type="number"
                value={pctB}
                onChange={(e) => setPctB(Number(e.target.value))}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <p className="text-lg font-bold text-sky-700 dark:text-sky-300">
              = {((pctA / 100) * pctB).toLocaleString(undefined, { maximumFractionDigits: 4 })}
            </p>
          </div>

          <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "अंकों का प्रतिशत (Marks %)" : "Marks / Ratio Percentage"}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={marksObt}
                onChange={(e) => setMarksObt(Number(e.target.value))}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="text-xs text-slate-500">/</span>
              <input
                type="number"
                value={marksTotal}
                onChange={(e) => setMarksTotal(Number(e.target.value))}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
              = {marksTotal > 0 ? ((marksObt / marksTotal) * 100).toFixed(2) : "0.00"}%
            </p>
          </div>
        </div>
      </section>

      {/* Age Calculator */}
      <section
        id="age-calculator"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "उम्र कैलकुलेटर (Age Calculator)" : "Age Calculator"}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {hi ? "जन्म तिथि" : "Date of Birth"}
            </label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {hi ? "आज / गणना की तारीख" : "Calculate Age On"}
            </label>
            <input
              type="date"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        {ageResult && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-900/60">
              <p className="text-2xl font-bold text-[#0f2744] dark:text-sky-300">{ageResult.years}</p>
              <p className="text-xs text-slate-500">{hi ? "साल" : "Years"}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-900/60">
              <p className="text-2xl font-bold text-[#0f2744] dark:text-sky-300">{ageResult.months}</p>
              <p className="text-xs text-slate-500">{hi ? "महीने" : "Months"}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-900/60">
              <p className="text-2xl font-bold text-[#0f2744] dark:text-sky-300">{ageResult.days}</p>
              <p className="text-xs text-slate-500">{hi ? "दिन" : "Days"}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4 text-center dark:bg-emerald-950/40">
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {ageResult.daysToNextBday}
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                {hi ? "अगले जन्मदिन में दिन" : "Days to birthday"}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Unit Converter */}
      <section
        id="unit-converter"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "यूनिट कन्वर्टर (Unit Converter)" : "Unit Converter"}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              ["length", hi ? "लंबाई" : "Length"],
              ["weight", hi ? "वज़न" : "Weight"],
              ["temp", hi ? "तापमान" : "Temperature"],
              ["area", hi ? "क्षेत्रफल (गज/एकड़)" : "Area (sq ft / gaj / acre)"],
              ["data", hi ? "डिजिटल डेटा" : "Data Storage"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchGroup(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                unitGroup === id
                  ? "bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="number"
            value={unitVal}
            onChange={(e) => setUnitVal(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={unitKeys.includes(fromUnit) ? fromUnit : unitKeys[0]}
            onChange={(e) => setFromUnit(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {unitKeys.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <select
            value={unitKeys.includes(toUnit) ? toUnit : unitKeys[0]}
            onChange={(e) => setToUnit(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {unitKeys.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>

        <p className="mt-4 text-xl font-bold text-sky-700 dark:text-sky-300">
          {unitVal} {fromUnit} = {Number.isFinite(unitResult) ? unitResult.toLocaleString(undefined, { maximumFractionDigits: 6 }) : "—"} {toUnit}
        </p>
      </section>
    </div>
  );
}
