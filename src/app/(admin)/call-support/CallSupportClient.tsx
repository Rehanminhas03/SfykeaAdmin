"use client";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import DetailDrawer, { DrawerSection, DrawerInfoRow } from "@/components/ui/DetailDrawer";
import { fetchSupport } from "@/store/slices/supportSlice";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import type { FsIssue, FsComplaint, FsRiderComplaint } from "@/lib/firestoreDb";
import type { FsBooking } from "@/types";
import type { StatusType } from "@/types";

const TABS = [
  { label: "Issue Logs", value: "issues" },
  { label: "Complaints Logs", value: "complaints" },
  { label: "Rider Complaints", value: "riders" },
  { label: "Booking Logs", value: "bookings" },
];

function statusBadge(status?: string): StatusType {
  const s = (status || "").toLowerCase();
  if (s === "resolved" || s === "done") return "completed";
  if (s === "in-progress" || s === "inprogress") return "in-progress";
  return "pending";
}

function fmtName(first?: string, last?: string) {
  return [first, last].filter(Boolean).join(" ").trim() || "—";
}

function fmtDate(ts?: string) {
  if (!ts) return "—";
  return ts.split(".")[0];
}

type SelectedItem =
  | { type: "issue"; data: FsIssue }
  | { type: "complaint"; data: FsComplaint }
  | { type: "rider"; data: FsRiderComplaint }
  | { type: "booking"; data: FsBooking };

export default function CallSupportClient() {
  const dispatch = useAppDispatch();
  const supportState = useAppSelector((s) => s.support);
  const bookingsState = useAppSelector((s) => s.bookings);

  useEffect(() => {
    dispatch(fetchSupport());
    dispatch(fetchBookings());
  }, [dispatch]);

  const isLoading =
    (supportState.loading && !supportState.loaded) ||
    (bookingsState.loading && !bookingsState.loaded);

  const issues = supportState.issues;
  const complaints = supportState.complaints;
  const riderComplaints = supportState.riderComplaints;
  const bookings = bookingsState.items;

  const [tab, setTab] = useState("issues");
  const [selected, setSelected] = useState<SelectedItem | null>(null);

  if (isLoading) return <SfykeaLoader />;

  const openIssues = issues.filter(
    (i) => (i.status || "pending").toLowerCase() !== "resolved"
  ).length;
  const openComplaints = complaints.filter(
    (c) => (c.status || "pending").toLowerCase() !== "resolved"
  ).length;
  const openRiderComplaints = riderComplaints.filter(
    (c) => (c.status || "pending").toLowerCase() !== "resolved"
  ).length;
  const resolved = [
    ...issues.filter((i) => (i.status || "").toLowerCase() === "resolved"),
    ...complaints.filter((c) => (c.status || "").toLowerCase() === "resolved"),
    ...riderComplaints.filter((c) => (c.status || "").toLowerCase() === "resolved"),
  ].length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-text-main tracking-tight">Support Center</h1>
        <p className="text-sm text-text-muted font-medium mt-1">
          Manage customer issues, complaints, rider complaints, and booking queries
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="AlertTriangle" color="red" label="Open Issues" value={openIssues} />
        <MiniStatCard icon="MessageSquare" color="amber" label="Open Complaints" value={openComplaints} />
        <MiniStatCard icon="Bike" color="purple" label="Rider Complaints" value={openRiderComplaints} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Resolved Total" value={resolved} />
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              tab === t.value
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            }`}
          >
            {t.label}
            <span className="ml-1.5 text-[10px] font-bold opacity-70">
              {t.value === "issues"
                ? issues.length
                : t.value === "complaints"
                ? complaints.length
                : t.value === "riders"
                ? riderComplaints.length
                : bookings.length}
            </span>
          </button>
        ))}
      </div>

      {tab === "issues" && (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issues.length === 0 ? (
                <TableRow>
                  <TableCell>
                    <span className="text-text-muted">No issues found</span>
                  </TableCell>
                </TableRow>
              ) : (
                issues.map((i) => (
                  <TableRow key={i.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelected({ type: "issue", data: i })}>
                    <TableCell>
                      <span className="text-sm font-semibold text-text-main">
                        {i.subject || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">
                        {fmtName(i.firstName, i.lastName)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{i.phone || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted line-clamp-2 max-w-xs">
                        {i.issues || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{fmtDate(i.timeStamp)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge status={statusBadge(i.status)}>{i.status || "pending"}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "complaints" && (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Complaint</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {complaints.length === 0 ? (
                <TableRow>
                  <TableCell>
                    <span className="text-text-muted">No complaints found</span>
                  </TableCell>
                </TableRow>
              ) : (
                complaints.map((c) => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelected({ type: "complaint", data: c })}>
                    <TableCell>
                      <span className="text-sm font-semibold text-text-main">
                        {c.subject || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">
                        {fmtName(c.firstName, c.lastName)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{c.phone || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted line-clamp-2 max-w-xs">
                        {c.complaint || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{fmtDate(c.timeStamp)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge status={statusBadge(c.status)}>{c.status || "pending"}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "riders" && (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Reported By</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Complaint</TableHead>
                <TableHead>Reply</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {riderComplaints.length === 0 ? (
                <TableRow>
                  <TableCell>
                    <span className="text-text-muted">No rider complaints found</span>
                  </TableCell>
                </TableRow>
              ) : (
                riderComplaints.map((c) => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelected({ type: "rider", data: c })}>
                    <TableCell>
                      <span className="text-sm font-semibold text-text-main">{c.subject || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">{c.firstName || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{c.phone || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted line-clamp-2 max-w-xs">{c.complaint || "—"}</span>
                    </TableCell>
                    <TableCell>
                      {c.reply ? (
                        <span className="text-xs text-emerald-600 line-clamp-1 max-w-[120px]">{c.reply}</span>
                      ) : (
                        <span className="text-xs text-slate-300">No reply</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{fmtDate(c.timeStamp)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge status={statusBadge(c.status)}>{c.status || "pending"}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "bookings" && (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Rider</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.length === 0 ? (
                <TableRow>
                  <TableCell>
                    <span className="text-text-muted">No bookings found</span>
                  </TableCell>
                </TableRow>
              ) : (
                bookings.map((b) => (
                  <TableRow key={b.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelected({ type: "booking", data: b })}>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-primary">
                        {b.id?.slice(0, 10) || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">
                        {fmtName(b.firstName, b.lastName)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-muted">{b.washType || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-muted">{b.area || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-muted">{b.riderBoy?.email || b.riderBoy?.name || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">{fmtDate(b.timeStamp)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge status={statusBadge(b.bookingStatus)}>
                        {b.bookingStatus || b.status || "pending"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {/* Detail Drawer */}
      <DetailDrawer
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        title={
          selected?.type === "issue" ? "Issue Details"
          : selected?.type === "complaint" ? "Complaint Details"
          : selected?.type === "rider" ? "Rider Complaint Details"
          : "Booking Details"
        }
      >
        {selected?.type === "issue" && (
          <>
            <DrawerSection title="Reporter Info">
              <DrawerInfoRow label="Name" value={fmtName(selected.data.firstName, selected.data.lastName)} />
              <DrawerInfoRow label="Phone" value={selected.data.phone || "—"} />
              <DrawerInfoRow label="User ID" value={<span className="text-xs font-mono break-all">{selected.data.userId || "—"}</span>} />
            </DrawerSection>
            <DrawerSection title="Issue">
              <DrawerInfoRow label="Subject" value={<span className="font-semibold">{selected.data.subject || "—"}</span>} />
              <div className="px-1">
                <p className="text-xs font-semibold text-text-muted mb-1">Description</p>
                <p className="text-sm text-text-main bg-slate-50 rounded-xl p-3 leading-relaxed">{selected.data.issues || "—"}</p>
              </div>
            </DrawerSection>
            {selected.data.customerResponse && (
              <DrawerSection title="Customer Response">
                <p className="text-sm text-text-main bg-blue-50 rounded-xl p-3 leading-relaxed">{selected.data.customerResponse}</p>
              </DrawerSection>
            )}
            <DrawerSection title="Admin Reply">
              {selected.data.reply ? (
                <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3 leading-relaxed">{selected.data.reply}</p>
              ) : (
                <p className="text-sm text-slate-400 italic">No reply yet</p>
              )}
            </DrawerSection>
            <DrawerSection title="Status & Info">
              <DrawerInfoRow label="Status" value={<Badge status={statusBadge(selected.data.status)}>{selected.data.status || "pending"}</Badge>} />
              <DrawerInfoRow label="Created" value={fmtDate(selected.data.timeStamp)} />
              {selected.data.statusAlpha && <DrawerInfoRow label="Status Alpha" value={selected.data.statusAlpha} />}
              {selected.data.statusBeta && <DrawerInfoRow label="Status Beta" value={selected.data.statusBeta} />}
              {selected.data.support && <DrawerInfoRow label="Support" value={selected.data.support} />}
              {selected.data.callButton && <DrawerInfoRow label="Call Button" value={selected.data.callButton} />}
            </DrawerSection>
          </>
        )}

        {selected?.type === "complaint" && (
          <>
            <DrawerSection title="Customer Info">
              <DrawerInfoRow label="Name" value={fmtName(selected.data.firstName, selected.data.lastName)} />
              <DrawerInfoRow label="Phone" value={selected.data.phone || "—"} />
              <DrawerInfoRow label="User ID" value={<span className="text-xs font-mono break-all">{selected.data.userId || "—"}</span>} />
            </DrawerSection>
            <DrawerSection title="Complaint">
              <DrawerInfoRow label="Subject" value={<span className="font-semibold">{selected.data.subject || "—"}</span>} />
              <div className="px-1">
                <p className="text-xs font-semibold text-text-muted mb-1">Message</p>
                <p className="text-sm text-text-main bg-slate-50 rounded-xl p-3 leading-relaxed">{selected.data.complaint || "—"}</p>
              </div>
            </DrawerSection>
            {selected.data.customerResponse && (
              <DrawerSection title="Customer Response">
                <p className="text-sm text-text-main bg-blue-50 rounded-xl p-3 leading-relaxed">{selected.data.customerResponse}</p>
              </DrawerSection>
            )}
            <DrawerSection title="Admin Reply">
              {selected.data.reply ? (
                <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3 leading-relaxed">{selected.data.reply}</p>
              ) : (
                <p className="text-sm text-slate-400 italic">No reply yet</p>
              )}
            </DrawerSection>
            <DrawerSection title="Status & Info">
              <DrawerInfoRow label="Status" value={<Badge status={statusBadge(selected.data.status)}>{selected.data.status || "pending"}</Badge>} />
              <DrawerInfoRow label="Created" value={fmtDate(selected.data.timeStamp)} />
              {selected.data.statusAlpha && <DrawerInfoRow label="Status Alpha" value={selected.data.statusAlpha} />}
              {selected.data.statusBeta && <DrawerInfoRow label="Status Beta" value={selected.data.statusBeta} />}
              {selected.data.support && <DrawerInfoRow label="Support" value={selected.data.support} />}
              {selected.data.callButton && <DrawerInfoRow label="Call Button" value={selected.data.callButton} />}
            </DrawerSection>
          </>
        )}

        {selected?.type === "rider" && (
          <>
            <DrawerSection title="Rider Info">
              <DrawerInfoRow label="Name" value={selected.data.firstName || "—"} />
              <DrawerInfoRow label="Phone" value={selected.data.phone || "—"} />
              <DrawerInfoRow label="User ID" value={<span className="text-xs font-mono break-all">{selected.data.userId || "—"}</span>} />
            </DrawerSection>
            <DrawerSection title="Complaint">
              <DrawerInfoRow label="Subject" value={<span className="font-semibold">{selected.data.subject || "—"}</span>} />
              <div className="px-1">
                <p className="text-xs font-semibold text-text-muted mb-1">Message</p>
                <p className="text-sm text-text-main bg-slate-50 rounded-xl p-3 leading-relaxed">{selected.data.complaint || "—"}</p>
              </div>
            </DrawerSection>
            <DrawerSection title="Admin Reply">
              {selected.data.reply ? (
                <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3 leading-relaxed">{selected.data.reply}</p>
              ) : (
                <p className="text-sm text-slate-400 italic">No reply yet</p>
              )}
            </DrawerSection>
            <DrawerSection title="Status & Info">
              <DrawerInfoRow label="Status" value={<Badge status={statusBadge(selected.data.status)}>{selected.data.status || "pending"}</Badge>} />
              <DrawerInfoRow label="Created" value={fmtDate(selected.data.timeStamp)} />
            </DrawerSection>
          </>
        )}

        {selected?.type === "booking" && (
          <>
            <DrawerSection title="Customer Info">
              <DrawerInfoRow label="Name" value={fmtName(selected.data.firstName, selected.data.lastName)} />
              <DrawerInfoRow label="Phone" value={selected.data.phone || "—"} />
              <DrawerInfoRow label="Booking ID" value={<span className="font-mono text-xs break-all">{selected.data.bookingId || selected.data.id || "—"}</span>} />
            </DrawerSection>
            <DrawerSection title="Service Details">
              <DrawerInfoRow label="Wash Type" value={selected.data.washType || "—"} />
              <DrawerInfoRow label="Package" value={selected.data.packageType || "—"} />
              <DrawerInfoRow label="Car Model" value={selected.data.carModel || "—"} />
              <DrawerInfoRow label="Car Type" value={selected.data.carType || "—"} />
              <DrawerInfoRow label="Car Number" value={selected.data.carNo || "—"} />
              <DrawerInfoRow label="Wax Added" value={selected.data.waxAdded || "—"} />
            </DrawerSection>
            <DrawerSection title="Location">
              <DrawerInfoRow label="Area" value={selected.data.area || "—"} />
              <DrawerInfoRow label="Address" value={selected.data.completeAddress || "—"} />
              <DrawerInfoRow label="Chosen Time" value={selected.data.chosenTime || "—"} />
            </DrawerSection>
            <DrawerSection title="Rider">
              <DrawerInfoRow label="Name" value={selected.data.riderBoy?.name || selected.data.name || "—"} />
              <DrawerInfoRow label="Email" value={selected.data.riderBoy?.email || selected.data.email || "—"} />
            </DrawerSection>
            <DrawerSection title="Payment">
              <DrawerInfoRow label="Amount" value={(() => {
                const raw = selected.data.total || selected.data.carWashPrice;
                const parsed = raw ? parseFloat(raw) : NaN;
                return !isNaN(parsed) && parsed > 0 ? `PKR ${parsed.toLocaleString()}` : "—";
              })()} />
              <DrawerInfoRow label="Method" value={selected.data.wallet === "true" ? "Wallet" : selected.data.transfer === "Yes" ? "Bank Transfer" : "Cash"} />
              <DrawerInfoRow label="Cash Status" value={selected.data.cashStatus || "—"} />
            </DrawerSection>
            <DrawerSection title="Status & Timeline">
              <DrawerInfoRow label="Status" value={<Badge status={statusBadge(selected.data.bookingStatus)}>{selected.data.bookingStatus || selected.data.status || "pending"}</Badge>} />
              <DrawerInfoRow label="Created" value={fmtDate(selected.data.timeStamp)} />
              {selected.data.onTheWayTime && <DrawerInfoRow label="On The Way" value={fmtDate(selected.data.onTheWayTime)} />}
              {selected.data.arrivedTime && <DrawerInfoRow label="Arrived" value={fmtDate(selected.data.arrivedTime)} />}
              {selected.data.washStartedTime && <DrawerInfoRow label="Wash Started" value={fmtDate(selected.data.washStartedTime)} />}
              {selected.data.washTime && <DrawerInfoRow label="Wash Completed" value={fmtDate(selected.data.washTime)} />}
              {selected.data.cancelTime && <DrawerInfoRow label="Cancelled At" value={fmtDate(selected.data.cancelTime)} />}
            </DrawerSection>
          </>
        )}
      </DetailDrawer>
    </div>
  );
}
