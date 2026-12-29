import React, { useState } from "react";
import { Plus, Edit2, Trash2, Eye, Users } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  logAdminActivity,
  pushAdminNotification,
} from "../lib/supabase";

export function TablesReservationsCustomersModule({
  mode,
}: {
  mode: "tables" | "reservations" | "customers";
}) {
  const {
    session,
    tables,
    reservations,
    customers,
    orders,
    refreshAllData,
    showToast,
    confirmAction,
  } = useRms();

  // Table state
  const [tableForm, setTableForm] = useState<Record<string, unknown> | null>(null);
  const [historyTable, setHistoryTable] = useState<Record<string, unknown> | null>(null);

  // Reservation state
  const [resForm, setResForm] = useState<Record<string, unknown> | null>(null);

  // Customer state
  const [custForm, setCustForm] = useState<Record<string, unknown> | null>(null);
  const [viewCust, setViewCust] = useState<Record<string, unknown> | null>(null);
  const [search, setSearch] = useState("");

  /* ---------------- 6. TABLE MANAGEMENT ---------------- */
  if (mode === "tables") {
    const saveTable = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!tableForm) return;
      const payload = {
        table_number: String(tableForm.table_number || "").trim(),
        seating_capacity: Number(tableForm.seating_capacity || 4),
        location: String(tableForm.location || "Main Hall").trim(),
        status: String(tableForm.status || "Available"),
        is_available: tableForm.status === "Available",
        notes: String(tableForm.notes || "").trim(),
      };
      if (tableForm.id) {
        const { error } = await supabase.from("tables").update(payload).eq("id", tableForm.id);
        if (error) return showToast("error", error.message);
        showToast("success", "Table updated.");
      } else {
        const { error } = await supabase.from("tables").insert(payload);
        if (error) return showToast("error", error.message);
        showToast("success", "Table created.");
      }
      setTableForm(null);
      refreshAllData();
    };

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex gap-3 text-xs">
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-300 font-bold">
              Available: {tables.filter((t) => t.status === "Available").length}
            </span>
            <span className="rounded-full bg-red-500/20 px-3 py-1 text-red-300 font-bold">
              Occupied: {tables.filter((t) => t.status === "Occupied").length}
            </span>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-300 font-bold">
              Reserved: {tables.filter((t) => t.status === "Reserved").length}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              setTableForm({
                id: "",
                table_number: `T-${tables.length + 1}`,
                seating_capacity: 4,
                location: "Main Hall",
                status: "Available",
                notes: "",
              })
            }
            className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Add Table
          </button>
        </div>

        {/* Visual Floor Layout */}
        {tables.length === 0 ? (
          <div className="rms-surface rounded-2xl p-12 text-center text-sm rms-muted">
            No dining tables configured yet. Click &ldquo;Add Table&rdquo; to design your floor layout.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {tables.map((t) => {
              const activeRes = reservations.filter(
                (r) =>
                  r.table_id === t.id &&
                  ["Pending", "Confirmed", "Seated"].includes(String(r.status))
              );
              const statusColor =
                t.status === "Available"
                  ? "border-emerald-500/60 bg-emerald-500/10"
                  : t.status === "Occupied"
                  ? "border-red-500/60 bg-red-500/10"
                  : "border-amber-500/60 bg-amber-500/10";
              return (
                <div
                  key={String(t.id)}
                  className={`rounded-2xl border-2 p-4 flex flex-col justify-between ${statusColor}`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-extrabold">{String(t.table_number)}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/30">
                        {String(t.status)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs rms-muted flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {String(t.seating_capacity)} Seats •{" "}
                      {String(t.location)}
                    </div>
                    {activeRes.length > 0 && (
                      <div className="mt-2 rounded-lg bg-black/25 p-1.5 text-[11px] text-amber-200">
                        Booked: {String(activeRes[0].customer_name)} ({String(activeRes[0].reservation_time).slice(0, 5)})
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-2 border-t border-white/10 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const next = t.status === "Available" ? "Occupied" : "Available";
                        await supabase
                          .from("tables")
                          .update({ status: next, is_available: next === "Available" })
                          .eq("id", t.id);
                        refreshAllData();
                      }}
                      className="text-[11px] font-bold underline cursor-pointer"
                    >
                      {t.status === "Available" ? "Mark Occupied" : "Mark Available"}
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setHistoryTable(t)}
                        className="p-1.5 rounded-lg bg-black/25 cursor-pointer"
                        title="Booking History"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTableForm({ ...t })}
                        className="p-1.5 rounded-lg bg-black/25 cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirmAction({
                            title: `Delete Table ${String(t.table_number)}?`,
                            message: "This table will be removed from the restaurant floor layout.",
                            onConfirm: async () => {
                              await supabase.from("tables").delete().eq("id", t.id);
                              showToast("success", "Table deleted.");
                              refreshAllData();
                            },
                          })
                        }
                        className="p-1.5 rounded-lg bg-black/25 text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tableForm && (
          <div
            onClick={() => setTableForm(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveTable}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3.5"
            >
              <h3 className="text-lg font-bold">
                {tableForm.id ? "Edit Table" : "Add Table"}
              </h3>
              <input
                type="text"
                required
                placeholder="Table Number *"
                value={String(tableForm.table_number || "")}
                onChange={(e) =>
                  setTableForm({ ...tableForm, table_number: e.target.value })
                }
                className="rms-input"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Capacity"
                  value={Number(tableForm.seating_capacity || 4)}
                  onChange={(e) =>
                    setTableForm({
                      ...tableForm,
                      seating_capacity: Number(e.target.value),
                    })
                  }
                  className="rms-input"
                />
                <input
                  type="text"
                  placeholder="Location (e.g. Rooftop, AC Hall)"
                  value={String(tableForm.location || "")}
                  onChange={(e) =>
                    setTableForm({ ...tableForm, location: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <select
                value={String(tableForm.status || "Available")}
                onChange={(e) =>
                  setTableForm({ ...tableForm, status: e.target.value })
                }
                className="rms-input"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Reserved">Reserved</option>
                <option value="Inactive">Inactive</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTableForm(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Save Table
                </button>
              </div>
            </form>
          </div>
        )}

        {historyTable && (
          <div
            onClick={() => setHistoryTable(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl rms-surface p-6 space-y-3 max-h-[80vh] overflow-y-auto"
            >
              <h3 className="text-lg font-bold">
                Booking &amp; Order History — {String(historyTable.table_number)}
              </h3>
              {reservations
                .filter((r) => r.table_id === historyTable.id)
                .map((r) => (
                  <div
                    key={String(r.id)}
                    className="rms-surface-alt rounded-xl p-3 text-xs flex justify-between"
                  >
                    <span>
                      {String(r.customer_name)} ({String(r.guests_count)} guests)
                    </span>
                    <span>
                      {String(r.reservation_date)} {String(r.reservation_time).slice(0, 5)} •{" "}
                      <strong>{String(r.status)}</strong>
                    </span>
                  </div>
                ))}
              <button
                type="button"
                onClick={() => setHistoryTable(null)}
                className="w-full rounded-xl py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 7. RESERVATION MANAGEMENT ---------------- */
  if (mode === "reservations") {
    const saveReservation = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!resForm) return;
      const payload = {
        customer_name: String(resForm.customer_name || "").trim(),
        contact_number: String(resForm.contact_number || "").trim(),
        guests_count: Number(resForm.guests_count || 2),
        reservation_date: String(resForm.reservation_date),
        reservation_time: String(resForm.reservation_time),
        table_id: resForm.table_id ? String(resForm.table_id) : null,
        status: String(resForm.status || "Pending"),
        special_requests: String(resForm.special_requests || "").trim(),
      };
      if (resForm.id) {
        const { error } = await supabase
          .from("reservations")
          .update(payload)
          .eq("id", resForm.id);
        if (error) return showToast("error", error.message);
        showToast("success", "Reservation updated.");
      } else {
        const { data, error } = await supabase
          .from("reservations")
          .insert(payload)
          .select("*")
          .single();
        if (error) return showToast("error", error.message);
        if (payload.table_id) {
          await supabase
            .from("tables")
            .update({ status: "Reserved", is_available: false })
            .eq("id", payload.table_id);
        }
        await pushAdminNotification(
          "New Reservation",
          `Reservation: ${payload.customer_name}`,
          `${payload.guests_count} guests on ${payload.reservation_date} at ${payload.reservation_time}`,
          data?.id
        );
        showToast("success", "Reservation created.");
      }
      setResForm(null);
      refreshAllData();
    };

    const tableMap = new Map(tables.map((t) => [String(t.id), String(t.table_number)]));

    return (
      <div className="space-y-5">
        <div className="flex justify-between items-center">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guest name or phone..."
            className="rms-input !max-w-sm"
          />
          <button
            type="button"
            onClick={() =>
              setResForm({
                id: "",
                customer_name: "",
                contact_number: "",
                guests_count: 4,
                reservation_date: new Date().toISOString().slice(0, 10),
                reservation_time: "20:00",
                table_id: "",
                status: "Confirmed",
                special_requests: "",
              })
            }
            className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Create Reservation
          </button>
        </div>

        <div className="space-y-3">
          {reservations
            .filter(
              (r) =>
                !search ||
                String(r.customer_name).toLowerCase().includes(search.toLowerCase()) ||
                String(r.contact_number).includes(search)
            )
            .map((r) => (
              <div
                key={String(r.id)}
                className="rms-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm">
                    {String(r.customer_name)} ({String(r.contact_number)})
                  </div>
                  <div className="text-xs rms-muted">
                    {String(r.reservation_date)} at {String(r.reservation_time).slice(0, 5)} •{" "}
                    {String(r.guests_count)} Guests • Table:{" "}
                    <strong>
                      {r.table_id ? tableMap.get(String(r.table_id)) || "Assigned" : "Unassigned"}
                    </strong>
                  </div>
                  {Boolean(r.special_requests) && (
                    <div className="text-xs text-[#c4b5fd] mt-1">
                      Note: {String(r.special_requests)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={String(r.status)}
                    onChange={async (e) => {
                      await supabase
                        .from("reservations")
                        .update({ status: e.target.value })
                        .eq("id", r.id);
                      refreshAllData();
                    }}
                    className="rms-input !w-auto !py-1.5 !text-xs font-bold"
                  >
                    {["Pending", "Confirmed", "Seated", "Completed", "Cancelled"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setResForm({ ...r, table_id: r.table_id || "" })}
                    className="p-2 rounded-lg rms-surface-alt cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
        </div>

        {resForm && (
          <div
            onClick={() => setResForm(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveReservation}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3.5"
            >
              <h3 className="text-lg font-bold">
                {resForm.id ? "Edit Reservation" : "New Reservation"}
              </h3>
              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={String(resForm.customer_name || "")}
                onChange={(e) =>
                  setResForm({ ...resForm, customer_name: e.target.value })
                }
                className="rms-input"
              />
              <input
                type="tel"
                required
                placeholder="Contact Number *"
                value={String(resForm.contact_number || "")}
                onChange={(e) =>
                  setResForm({ ...resForm, contact_number: e.target.value })
                }
                className="rms-input"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={Number(resForm.guests_count || 2)}
                  onChange={(e) =>
                    setResForm({ ...resForm, guests_count: Number(e.target.value) })
                  }
                  className="rms-input"
                />
                <input
                  type="date"
                  required
                  value={String(resForm.reservation_date || "")}
                  onChange={(e) =>
                    setResForm({ ...resForm, reservation_date: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="time"
                  required
                  value={String(resForm.reservation_time || "20:00")}
                  onChange={(e) =>
                    setResForm({ ...resForm, reservation_time: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <select
                value={String(resForm.table_id || "")}
                onChange={(e) =>
                  setResForm({ ...resForm, table_id: e.target.value })
                }
                className="rms-input"
              >
                <option value="">-- Assign Table (Optional) --</option>
                {tables.map((t) => (
                  <option key={String(t.id)} value={String(t.id)}>
                    {String(t.table_number)} ({String(t.seating_capacity)} seats)
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                placeholder="Special Requests"
                value={String(resForm.special_requests || "")}
                onChange={(e) =>
                  setResForm({ ...resForm, special_requests: e.target.value })
                }
                className="rms-input"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResForm(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Save Reservation
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 8. CUSTOMER MANAGEMENT (ADMIN CRM ONLY) ---------------- */
  const saveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custForm) return;
    const payload = {
      full_name: String(custForm.full_name || "").trim(),
      mobile_number: String(custForm.mobile_number || "").trim(),
      email: String(custForm.email || "").trim(),
      address: String(custForm.address || "").trim(),
      notes: String(custForm.notes || "").trim(),
    };
    if (custForm.id) {
      const { error } = await supabase.from("customers").update(payload).eq("id", custForm.id);
      if (error) return showToast("error", error.message);
      showToast("success", "Customer record updated.");
    } else {
      const { error } = await supabase.from("customers").insert(payload);
      if (error) return showToast("error", error.message);
      await logAdminActivity(session?.user.id, "CUSTOMER_ADDED", "customers", payload.full_name);
      showToast("success", "Customer added to CRM.");
    }
    setCustForm(null);
    refreshAllData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, mobile or email..."
          className="rms-input !max-w-sm"
        />
        <button
          type="button"
          onClick={() =>
            setCustForm({
              id: "",
              full_name: "",
              mobile_number: "",
              email: "",
              address: "",
              notes: "",
            })
          }
          className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" /> Add Customer Record
        </button>
      </div>

      <div className="rms-surface rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
            <tr>
              <th className="p-3.5">Customer Name</th>
              <th className="p-3.5">Mobile</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Total Spending</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {customers
              .filter(
                (c) =>
                  !search ||
                  String(c.full_name).toLowerCase().includes(search.toLowerCase()) ||
                  String(c.mobile_number).includes(search)
              )
              .map((c) => (
                <tr key={String(c.id)}>
                  <td className="p-3.5 font-bold">{String(c.full_name)}</td>
                  <td className="p-3.5">{String(c.mobile_number)}</td>
                  <td className="p-3.5 rms-muted">{String(c.email || "—")}</td>
                  <td className="p-3.5 font-extrabold text-[#EC4899]">
                    ₹{Number(c.total_spending || 0).toFixed(2)} ({String(c.total_orders || 0)} orders)
                  </td>
                  <td className="p-3.5 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setViewCust(c)}
                      className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                      title="View Order History"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustForm({ ...c })}
                      className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction({
                          title: `Delete Customer "${String(c.full_name)}"?`,
                          message: "Customer record will be removed (past orders remain intact).",
                          onConfirm: async () => {
                            await supabase.from("customers").delete().eq("id", c.id);
                            showToast("success", "Customer deleted.");
                            refreshAllData();
                          },
                        })
                      }
                      className="p-1.5 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {custForm && (
        <div
          onClick={() => setCustForm(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveCustomer}
            className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
          >
            <h3 className="text-lg font-bold">
              {custForm.id ? "Edit Customer" : "Add Customer"}
            </h3>
            <input
              type="text"
              required
              placeholder="Customer Name *"
              value={String(custForm.full_name || "")}
              onChange={(e) =>
                setCustForm({ ...custForm, full_name: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number *"
              value={String(custForm.mobile_number || "")}
              onChange={(e) =>
                setCustForm({ ...custForm, mobile_number: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={String(custForm.email || "")}
              onChange={(e) =>
                setCustForm({ ...custForm, email: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="text"
              placeholder="Address"
              value={String(custForm.address || "")}
              onChange={(e) =>
                setCustForm({ ...custForm, address: e.target.value })
              }
              className="rms-input"
            />
            <textarea
              rows={2}
              placeholder="Customer Preferences / Notes"
              value={String(custForm.notes || "")}
              onChange={(e) =>
                setCustForm({ ...custForm, notes: e.target.value })
              }
              className="rms-input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustForm(null)}
                className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {viewCust && (
        <div
          onClick={() => setViewCust(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl rms-surface p-6 space-y-3 max-h-[82vh] overflow-y-auto"
          >
            <h3 className="text-lg font-bold">{String(viewCust.full_name)}</h3>
            <p className="text-xs rms-muted">
              {String(viewCust.mobile_number)} • {String(viewCust.email || "No email")} •{" "}
              {String(viewCust.address || "No address")}
            </p>
            {Boolean(viewCust.notes) && (
              <p className="text-xs text-[#c4b5fd]">Notes: {String(viewCust.notes)}</p>
            )}
            <h4 className="font-bold text-xs pt-2 border-t border-[var(--border-subtle)]">
              Order History
            </h4>
            {orders
              .filter(
                (o) =>
                  o.customer_id === viewCust.id ||
                  (viewCust.mobile_number && o.customer_mobile === viewCust.mobile_number)
              )
              .map((o) => (
                <div
                  key={String(o.id)}
                  className="rms-surface-alt rounded-xl p-3 text-xs flex justify-between"
                >
                  <span>
                    {String(o.order_number)} • {new Date(String(o.created_at)).toLocaleDateString()}
                  </span>
                  <span className="font-bold">
                    ₹{Number(o.total_amount).toFixed(2)} ({String(o.status)})
                  </span>
                </div>
              ))}
            <button
              type="button"
              onClick={() => setViewCust(null)}
              className="w-full rounded-xl py-2 text-xs rms-surface-alt cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
