"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Calendar as CalendarIcon } from "lucide-react";

/* ============================================================================
   TYPES & MOCK DATA
   ============================================================================ */
interface FaultData {
  [key: string]: number; // key format: "carriageName_doorLabel" e.g. "TC1-1_D4"
}

const CARRIAGE_LIST = [
  { id: 1, name: "Car 1 Status" },
  { id: 2, name: "Car 2 Status" },
  { id: 3, name: "Car 3 Status" },
  { id: 4, name: "Car 4 Status" },
  { id: 5, name: "Car 5 Status" },
  { id: 6, name: "Car 6 Status" },
  { id: 7, name: "Car 7 Status" },
  { id: 8, name: "Car 8 Status" },
  { id: 9, name: "Car 9 Status" },
  { id: 10, name: "Car 10 Status" },
  { id: 11, name: "Car 11 Status" },
  { id: 12, name: "Car 12 Status" },
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DoorFaultDashboard() {
  /* ============================================================================
     STATES
     ============================================================================ */
  // Date Picker States
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [doorFaultData, setDoorFaultData] = useState<any[]>([]);

  // Initialize selectedDate to the CSV date range (25 May to 3 June 2026) on client mount to avoid hydration mismatch
  useEffect(() => {
    const start = new Date(2026, 4, 25); // May is index 4
    const end = new Date(2026, 5, 3); // June is index 5
    const tempDates: Date[] = [];
    const current = new Date(start);
    while (current.getTime() <= end.getTime()) {
      tempDates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    setSelectedDates(tempDates);
    setCalendarMonth(4); // May
    setCalendarYear(2026);
  }, []);

  // Fetch live JSON data from the GET API (/api/data)
  useEffect(() => {
    async function fetchLiveFaults() {
      try {
        const res = await fetch("/api/data");
        if (res.ok) {
          const data = await res.json();
          setDoorFaultData(data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch door faults from API:", error);
      }
    }
    fetchLiveFaults();
  }, []);

  const calendarRef = useRef<HTMLDivElement>(null);

  /* ============================================================================
     EFFECTS
     ============================================================================ */
  // Close calendar when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setIsCalendarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ============================================================================
     FAULTS DATA HANDLER
     ============================================================================ */
  const faults = useMemo(() => {
    const result: FaultData = {};
    selectedDates.forEach((date) => {
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;

      const dayData = doorFaultData.find((d: any) => d.date === dateStr);
      if (dayData && dayData.cars) {
        dayData.cars.forEach((car: any) => {
          const carriageName = `Car ${car.car_number} Status`;
          if (car.doors) {
            car.doors.forEach((door: any) => {
              const doorLabel = `Door ${door.door_number}`;
              const key = `${carriageName}_${doorLabel}`;
              result[key] = (result[key] || 0) + door.status;
            });
          }
        });
      }
    });
    return result;
  }, [selectedDates, doorFaultData]);

  const getFaultCount = (carriageName: string, doorLabel: string) => {
    return faults[`${carriageName}_${doorLabel}`] || 0;
  };

  /* ============================================================================
     CALENDAR HELPER FUNCTIONS
     ============================================================================ */
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((prev) => prev - 1);
    } else {
      setCalendarMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((prev) => prev + 1);
    } else {
      setCalendarMonth((prev) => prev + 1);
    }
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear()
    );
  };

  const isDateSelected = (date: Date) => {
    return selectedDates.some((d) => isSameDay(d, date));
  };

  const selectDate = (date: Date) => {
    setSelectedDates((prev) => {
      const exists = prev.some((d) => isSameDay(d, date));

      if (prev.length === 1 && !exists) {
        // Range selection between the 1 existing date and the clicked date
        const start = prev[0];
        const end = date;

        const startTime = Math.min(start.getTime(), end.getTime());
        const endTime = Math.max(start.getTime(), end.getTime());

        const tempDates: Date[] = [];
        let current = new Date(startTime);

        while (current.getTime() <= endTime) {
          tempDates.push(new Date(current));
          current.setDate(current.getDate() + 1);
        }
        return tempDates;
      } else {
        // Standard toggle behavior (manual select/deselect)
        if (exists) {
          return prev.filter((d) => !isSameDay(d, date));
        } else {
          return [...prev, date];
        }
      }
    });
  };

  const generateCalendarDays = () => {
    const firstDayIndex = getFirstDayOfMonth(calendarYear, calendarMonth);
    const totalDays = getDaysInMonth(calendarYear, calendarMonth);
    const prevMonthTotalDays = getDaysInMonth(calendarYear, calendarMonth - 1);

    const daysList = [];

    // Trailing days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthTotalDays - i;
      const prevMonth = calendarMonth === 0 ? 11 : calendarMonth - 1;
      const prevYear = calendarMonth === 0 ? calendarYear - 1 : calendarYear;
      daysList.push({
        day: d,
        isCurrentMonth: false,
        date: new Date(prevYear, prevMonth, d),
      });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      daysList.push({
        day: i,
        isCurrentMonth: true,
        date: new Date(calendarYear, calendarMonth, i),
      });
    }

    // Leading days from next month to fill standard 42 cells (6 rows)
    const remainingCells = 42 - daysList.length;
    for (let i = 1; i <= remainingCells; i++) {
      const nextMonth = calendarMonth === 11 ? 0 : calendarMonth + 1;
      const nextYear = calendarMonth === 11 ? calendarYear + 1 : calendarYear;
      daysList.push({
        day: i,
        isCurrentMonth: false,
        date: new Date(nextYear, nextMonth, i),
      });
    }

    return daysList;
  };

  const getFormattedSelectedDate = () => {
    if (selectedDates.length === 0) return "Select Date(s)";
    if (selectedDates.length === 1) {
      const selectedDate = selectedDates[0];
      const dd = String(selectedDate.getDate()).padStart(2, "0");
      const mm = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const yyyy = selectedDate.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
    return `${selectedDates.length} Dates Selected`;
  };

  /* ============================================================================
     RENDER CARRIAGES LIST
     ============================================================================ */
  const carriagesList = CARRIAGE_LIST;

  return (
    <div className="min-h-screen bg-[#070b13] text-slate-100 flex flex-col font-sans p-4 md:p-6 transition-all duration-300">
      {/* HEADER SECTION */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 select-none">
        {/* Left Side: Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#111f37] border border-[#1e345e] shadow-md transition-transform hover:scale-105 active:scale-95 duration-200">
            {/* Custom elegant Door Icon */}
            <svg
              className="w-5 h-5 text-blue-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 3v18" />
              <circle cx="16" cy="12" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Door's Fault Counting
          </h1>
        </div>

        {/* Right Side: Inputs */}
        <div className="flex items-center gap-3 w-full sm:w-auto relative">
          {/* Calendar Picker Trigger */}
          <div className="relative" ref={calendarRef}>
            <button
              onClick={() => {
                setIsCalendarOpen(!isCalendarOpen);
                if (!isCalendarOpen && selectedDates.length > 0) {
                  setCalendarMonth(
                    selectedDates[selectedDates.length - 1].getMonth(),
                  );
                  setCalendarYear(
                    selectedDates[selectedDates.length - 1].getFullYear(),
                  );
                }
              }}
              className="flex items-center gap-2 px-3 py-2 bg-[#0d1627] hover:bg-[#121f37] active:bg-[#0d1627] border border-[#1d355f] rounded-lg text-sm text-[#8ba5ce] font-medium transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm cursor-pointer min-w-[140px] justify-between"
            >
              <span className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-blue-900" />
                <span
                  className={
                    selectedDates.length > 0
                      ? "text-slate-500 "
                      : "text-[#4d6a97]"
                  }
                >
                  {getFormattedSelectedDate()}
                </span>
              </span>
              {selectedDates.length > 0 && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDates([]);
                  }}
                  className="hover:text-red-400 text-slate-500 text-xs px-1 ml-2"
                  title="Clear Dates"
                >
                  ✕
                </span>
              )}
            </button>

            {/* Premium Floating Calendar Dropdown */}
            {isCalendarOpen && (
              <div className="absolute right-0 mt-2 z-50 bg-white text-slate-800 shadow-2xl rounded-2xl p-4 border border-slate-200 w-80 animate-in fade-in slide-in-from-top-2 duration-150">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={handlePrevMonth}
                    className="p-1 hover:bg-slate-100 rounded-full transition-colors duration-150 focus:outline-none"
                  >
                    <svg
                      className="w-5 h-5 text-slate-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>

                  <div className="flex items-center gap-1">
                    <select
                      value={calendarMonth}
                      onChange={(e) => setCalendarMonth(Number(e.target.value))}
                      className="font-bold text-slate-800 text-sm md:text-base bg-transparent outline-none cursor-pointer hover:bg-slate-100 rounded p-1 transition-colors"
                    >
                      {MONTH_NAMES.map((month, idx) => (
                        <option key={month} value={idx}>
                          {month}
                        </option>
                      ))}
                    </select>

                    <select
                      value={calendarYear}
                      onChange={(e) => setCalendarYear(Number(e.target.value))}
                      className="font-semibold text-slate-600 text-sm md:text-base bg-transparent outline-none cursor-pointer hover:bg-slate-100 rounded p-1 transition-colors"
                    >
                      {Array.from({ length: 30 }, (_, i) => {
                        const year = 2000 + i; // 2000 to 2100
                        return (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <button
                    onClick={handleNextMonth}
                    className="p-1 hover:bg-slate-100 rounded-full transition-colors duration-150 focus:outline-none"
                  >
                    <svg
                      className="w-5 h-5 text-slate-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>

                {/* Day Labels */}
                <div className="grid grid-cols-7 gap-1 text-center mb-1">
                  {DAYS_OF_WEEK.map((day) => (
                    <span
                      key={day}
                      className="text-[11px] font-bold text-slate-400 py-1 uppercase tracking-wider"
                    >
                      {day}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {generateCalendarDays().map(
                    ({ day, isCurrentMonth, date }, idx) => {
                      const selected = isDateSelected(date);
                      return (
                        <button
                          key={idx}
                          onClick={() => selectDate(date)}
                          className={`
                          relative py-1.5 text-xs font-semibold rounded-full flex items-center justify-center w-8 h-8 mx-auto transition-all duration-150 focus:outline-none cursor-pointer
                          ${!isCurrentMonth && !selected ? "text-slate-300 font-normal" : ""}
                          ${
                            selected
                              ? "bg-gradient-to-br from-blue-700 to-indigo-900 text-white shadow-[0_0_10px_rgba(16,185,129,0.35)] scale-110 border-0"
                              : isCurrentMonth
                                ? "text-slate-800 hover:bg-slate-100"
                                : "hover:bg-slate-50"
                          }
                        `}
                        >
                          {day}
                          {selected && (
                            <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping"></div>
                          )}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Selected Dates Range Display */}
          {selectedDates.length > 0 &&
            (() => {
              const sorted = [...selectedDates].sort(
                (a, b) => a.getTime() - b.getTime(),
              );
              const first = sorted[0];
              const last = sorted[sorted.length - 1];
              const formatDate = (d: Date) => {
                const dd = String(d.getDate()).padStart(2, "0");
                const mm = String(d.getMonth() + 1).padStart(2, "0");
                const yyyy = d.getFullYear();
                return `${dd}/${mm}/${yyyy}`;
              };
              const isSingle = sorted.length === 1;

              return (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0d1627]/80 border border-[#1d355f] rounded-lg">
                  <span className="text-[10px] font-semibold text-[#4d6a97] uppercase tracking-wider whitespace-nowrap mr-1">
                    Active:
                  </span>
                  <div className="flex items-center gap-1.5 flex-nowrap">
                    {/* First Date Chip */}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-900/40 border border-blue-600/40 text-[11px] font-medium text-white whitespace-nowrap">
                      {formatDate(first)}
                    </span>

                    {/* Arrow & Last Date (only if multi-select) */}
                    {!isSingle && (
                      <>
                        <span className="text-[#4d6a97] text-xs font-bold">
                          →
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-900/40 border border-blue-600/40 text-[11px] font-medium text-white whitespace-nowrap">
                          {formatDate(last)}
                        </span>
                      </>
                    )}

                    {/* Date count badge */}
                    {sorted.length > 2 && (
                      <span className="text-[10px] text-[#4d6a97] font-semibold whitespace-nowrap">
                        ({sorted.length} dates)
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>
      </header>

      {/* MAIN CONTENT GRID OF 12 CARS */}
      <main className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 flex-1 pb-6">
        {carriagesList.map((car) => {
          // Check if any door in this carriage has active faults
          const doorLabels = [
            "Door 1",
            "Door 2",
            "Door 3",
            "Door 4",
            "Door 5",
            "Door 6",
            "Door 7",
            "Door 8",
          ];
          const hasAnyFaults = doorLabels.some(
            (label) => getFaultCount(car.name, label) > 0,
          );

          return (
            <div
              key={car.id}
              className={`
                flex flex-col rounded-2xl bg-[#0f192b]/95 border transition-all duration-300 shadow-md group
                ${
                  hasAnyFaults
                    ? "border-[#2c4b82] shadow-[0_4px_20px_rgba(59,130,246,0.06)] hover:border-blue-500/40"
                    : "border-[#15243e] hover:border-[#1e3458]"
                }
              `}
            >
              {/* Carriage Header */}
              <div className="text-center py-2.5 rounded-t-2xl border-b text-xs font-bold tracking-wider select-none bg-slate-700 border-slate-600 text-slate-200">
                {car.name}
              </div>

              {/* Carriage Body (Grid of Doors) */}
              <div className="p-3 bg-[#0d1627]/40 rounded-b-2xl flex-1 grid grid-cols-4 gap-2.5">
                {doorLabels.map((label) => {
                  const count = getFaultCount(car.name, label);
                  const isFaulty = count > 0;

                  return (
                    <div
                      key={label}
                      className={`
                        relative bg-[#070b14]/90 border rounded-xl p-1.5 flex flex-col justify-between transition-all duration-200 select-none aspect-[4/5]
                        ${
                          isFaulty
                            ? "border-blue-500/45 shadow-[0_0_12px_rgba(59,130,246,0.18)]"
                            : "border-[#152643]"
                        }
                      `}
                    >
                      {/* Door Identifier */}
                      <span
                        className={`
                        text-[8px] font-bold tracking-wider
                        ${isFaulty ? "text-blue-300" : "text-[#4d6a97]"}
                      `}
                      >
                        {label}
                      </span>

                      {/* Fault Number Display (from API / dummy data) */}
                      <span
                        className={`
                        text-2xl font-bold text-center flex-1 flex items-center justify-center transition-all duration-300
                        ${isFaulty ? "text-white scale-110 drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]" : "text-slate-400"}
                      `}
                      >
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
