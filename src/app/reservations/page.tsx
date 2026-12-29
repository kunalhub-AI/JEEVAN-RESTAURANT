"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Users, Clock, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

interface ReservationRow {
  id: string;
  reservation_code: string;
  party_size: number;
  reservation_date: string;
  reservation_time: string;
  status: string;
  special_requests: string;
}

export default function ReservationsPage() {
  const { customer } = useApp();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [partySize, setPartySize] = useState(4);
  const [reservationDate, setReservationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reservationTime, setReservationTime] = useState("20:00");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState("");
  const [error, setError] = useState("");
  const [myReservations, setMyReservations] = useState<ReservationRow[]>([]);

  useEffect(() => {
    if (customer) {
      setCustomerName(customer.name);
      setCustomerPhone(customer.phone);
      setCustomerEmail(customer.email);
      fetch("/api/v1/reservations")
        .then((r) => r.json())
        .then((d) =>
          setMyReservations(Array.isArray(d.reservations) ? d.reservations : [])
        )
        .catch(() => {});
    }
  }, [customer, confirmedCode]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setConfirmedCode("");
    try {
      const res = await fetch("/api/v1/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          partySize,
          reservationDate,
          reservationTime,
          specialRequests,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create reservation.");
      } else {
        setConfirmedCode(data.reservation.reservationCode);
        setSpecialRequests("");
      }
    } catch {
      setError("Network error while booking table.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
            Dine With Family
          </span>
          <h1 className="mt-1 font-serif text-3xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50">
            Table Reservations
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#5a6b60] dark:text-cream-200/75">
            Reserve a dining table at Jeevan Restaurant for family dinners, celebrations, and group lunches.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleBook}
            className="lg:col-span-7 rounded-3xl border border-gold-500/35 bg-white dark:bg-charcoal-900 p-6 sm:p-8 shadow-lg space-y-4"
          >
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50">
              Reserve Your Table
            </h2>

            {confirmedCode && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400 bg-emerald-50 p-4 text-xs text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                <div>
                  <strong>Reservation Request Received!</strong> Reference Code:{" "}
                  <span className="font-mono font-bold">{confirmedCode}</span>.
                  Our team will confirm your table shortly.
                </div>
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Guest Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  <Users className="inline h-3.5 w-3.5 mr-1 text-gold-600" />
                  Guests *
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value))}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  <Calendar className="inline h-3.5 w-3.5 mr-1 text-gold-600" />
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  <Clock className="inline h-3.5 w-3.5 mr-1 text-gold-600" />
                  Time *
                </label>
                <input
                  type="time"
                  required
                  value={reservationTime}
                  onChange={(e) => setReservationTime(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Special Requests (Optional)
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Birthday table, high chair, family hall seating..."
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-gradient-to-r from-forest-900 to-forest-800 dark:from-gold-500 dark:to-gold-400 py-3.5 text-sm font-bold text-gold-300 dark:text-forest-950 shadow-lg hover:brightness-110 transition-all cursor-pointer"
            >
              {submitting ? "Booking Table..." : "Request Table Reservation"}
            </button>
          </form>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl border border-gold-500/30 bg-forest-950 text-cream-50 p-6 space-y-3">
              <h3 className="font-serif text-xl font-bold text-gold-300">
                Your Reservations
              </h3>
              {!customer ? (
                <p className="text-xs text-cream-200/75">
                  No login required. Submit the form and our team will confirm your table directly by phone.
                </p>
              ) : myReservations.length === 0 ? (
                <p className="text-xs text-cream-200/75">
                  No reservations booked under your account yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myReservations.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-gold-500/25 bg-forest-900/80 p-3.5 text-xs"
                    >
                      <div className="flex justify-between font-bold text-gold-300">
                        <span>{r.reservation_code}</span>
                        <span>{r.status}</span>
                      </div>
                      <div className="mt-1 text-cream-100">
                        {r.reservation_date} at {r.reservation_time} •{" "}
                        {r.party_size} Guests
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
