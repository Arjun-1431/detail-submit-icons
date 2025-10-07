"use client";

import { ALL_ICONS, isBusinessCard } from "../components/order-helpers";
import { SectionTitle } from "./ui";

/* ========= helpers for per-product call banner ========= */
const _norm = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();

function ProductCallBanner({ name, tel = "+919424498204" }) {
  return (
    <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900 shadow">
      <div className="text-sm font-semibold">
        Take a screenshot of this number. Then call us to submit your details. Tell us your 4-digit order ID (shown above) and your product name (shown above the call button).
      </div>
      <ul className="mt-1 list-disc pl-5 text-sm">
        <li>{name}</li>
      </ul>
      <button
        type="button"
        onClick={() => {
          if (typeof window !== "undefined") {
            window.open(`tel:${tel}`, "_self");
          }
        }}
        className="mt-3 inline-flex items-center rounded-lg bg-gradient-to-r from-emerald-500 to-green-600 px-4 py-2 text-xs font-bold text-white shadow hover:scale-105 transition-transform"
      >
        📞 Call Us Now: {tel.replace(/^\+91/, "")}
      </button>
    </div>
  );
}
/* ======================================================= */

export default function OrderCard({
  order,
  form,
  onBizChange,
  onIconChange,
  onCustomIconChange,
  onLogoUpload,
  onUpiUpload,
  onNameChange,
  onToggleConsent,
  expanded,
  toggleExpanded,
  /* NEW: safely optional props */
  unknownProducts = [],
  supportNumber = "+919424498204",
}) {
  if (!form) return null;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/40 overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={toggleExpanded}
        className="group w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-4 text-left transition-colors hover:bg-gradient-to-r hover:from-indigo-50/70 hover:to-sky-50/70"
      >
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base sm:text-lg font-bold text-slate-900">
              Order #{order.order_name}
            </span>
            <span className="inline-flex items-center rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-xs font-medium">
              {order.payment_status || "payment"}
            </span>
            {order.fulfillment_status && (
              <span className="inline-flex items-center rounded-md bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 text-xs font-medium">
                {order.fulfillment_status}
              </span>
            )}
          </div>
          <div className="text-sm text-slate-600 line-clamp-1">
            {order.product_name || "—"}
          </div>
        </div>

        <svg
          className={`h-5 w-5 text-slate-500 transition-transform group-hover:text-slate-700 ${
            expanded ? "rotate-180" : ""
          }`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {/* Body */}
      {expanded && (
        <div className="px-4 sm:px-6 pb-6">
          {/* Business Name */}
          <div className="mb-6">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Business Name{" "}
              <span className="text-slate-500">(Printed over the standee)</span>
            </label>
            <input
              type="text"
              value={form.biz}
              onChange={(e) => onBizChange(e.target.value)}
              disabled={form.done}
              placeholder="Your shop / clinic / brand name"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
            />
          </div>

          {/* Products */}
          <div className="space-y-8">
            {form.products.map((prod, pi) => {
              const isCard = isBusinessCard(prod);
              const hasUpi = !isCard && form.iconsSelected[pi]?.includes("UPI");
              const hasLogo = Boolean(form.logoFiles[pi]);
              const hasName = (form.customerNames[pi] || "").trim() !== "";
              const needsConsent = isCard && (hasLogo || hasName);
              const consentChecked = !!form.consents[pi];

              // NEW: unknown product => show call banner only
              const isUnknown = (unknownProducts || []).some(
                (u) => _norm(u) === _norm(prod)
              );
              if (isUnknown) {
                return (
                  <div
                    key={pi}
                    className="border-t border-slate-200 pt-6 first:border-0 first:pt-0"
                  >
                    <ProductCallBanner name={prod} tel={supportNumber} />
                  </div>
                );
              }

              // Regular product UI (unchanged)
              return (
                <div
                  key={pi}
                  className="border-t border-slate-200 pt-6 first:border-0 first:pt-0"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <SectionTitle>{prod}</SectionTitle>
                    {isCard ? (
                      <span className="rounded-full bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200 px-2 py-0.5 text-[11px]">
                        Business Card
                      </span>
                    ) : (
                      <span className="rounded-full bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 text-[11px]">
                        Standee / Product
                      </span>
                    )}
                  </div>

                  {isCard ? (
                    <>
                      {/* Name */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Enter Your Name Printend over a Card
                        </label>
                        <input
                          type="text"
                          value={form.customerNames[pi] || ""}
                          onChange={(e) => onNameChange(pi, e.target.value)}
                          disabled={form.done}
                          placeholder="e.g., Dr. Riya Sharma"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
                        />
                        <p className="mt-1 text-xs text-slate-500">
                          Yeh naam aapke business card par print hoga.
                        </p>
                      </div>

                      {/* Logo */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Upload Logo (PNG/JPG)
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-3 py-3 text-sm transition hover:bg-slate-100">
                          <span className="text-slate-700">Choose file</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => onLogoUpload(pi, e)}
                            disabled={form.done}
                            className="hidden"
                          />
                          <span className="text-slate-400">Browse</span>
                        </label>
                        {form.logoPreviews[pi] && (
                          <img
                            src={form.logoPreviews[pi]}
                            alt="Logo preview"
                            className="mt-3 h-24 w-24 rounded-md border object-cover shadow-sm"
                          />
                        )}
                      </div>

                      {/* Consent */}
                      {needsConsent && (
                        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                          <label className="flex items-start gap-2 text-sm text-amber-900">
                            <input
                              type="checkbox"
                              checked={consentChecked}
                              onChange={() => onToggleConsent(pi)}
                              className="mt-0.5 accent-amber-600"
                              disabled={form.done}
                            />
                            <span>
                              I confirm I have rights to this logo and I allow
                              printing this <strong>logo</strong> and the{" "}
                              <strong>name</strong> on my Business Card.
                              <span className="block text-xs text-amber-700">
                                (Agar aap logo ya name dete ho, to ye Business
                                Card par print hoga.)
                              </span>
                            </span>
                          </label>
                          {!consentChecked && (
                            <p className="mt-2 text-xs font-medium text-red-600">
                              * Consent required.
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Icons */}
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Select Icons ({form.iconsSelected[pi]?.length || 0})
                      </label>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {form.iconsSelected[pi]?.map((icon, ii) => {
                          const current = icon || ""; // empty = placeholder
                          const showCustom =
                            current === "Other" ||
                            (!ALL_ICONS.includes(current) && current !== "");

                          return (
                            <div key={ii} className="flex flex-col gap-2">
                              <select
                                value={
                                  current && ALL_ICONS.includes(current)
                                    ? current
                                    : current === "" || showCustom
                                    ? current === ""
                                      ? ""
                                      : "Other"
                                    : current
                                }
                                onChange={(e) =>
                                  onIconChange(pi, ii, e.target.value)
                                }
                                disabled={form.done}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 hover:shadow-sm disabled:bg-slate-100"
                              >
                                <option value="">{`Select Icon ${ii + 1}`}</option>
                                {ALL_ICONS.map((ic) => (
                                  <option key={ic} value={ic}>
                                    {ic}
                                  </option>
                                ))}
                              </select>

                              {showCustom && (
                                <input
                                  type="text"
                                  value={
                                    current === "Other" ||
                                    ALL_ICONS.includes(current)
                                      ? ""
                                      : current
                                  }
                                  placeholder="Enter Your Icon name"
                                  onChange={(e) =>
                                    onCustomIconChange(pi, ii, e.target.value)
                                  }
                                  disabled={form.done}
                                  className="w-full rounded-lg border border-indigo-300/70 bg-indigo-50/40 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 placeholder:text-indigo-400"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Logo */}
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Upload Logo (PNG/JPG)
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-3 py-3 text-sm transition hover:bg-slate-100">
                          <span className="text-slate-700">Choose file</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => onLogoUpload(pi, e)}
                            disabled={form.done}
                            className="hidden"
                          />
                          <span className="text-slate-400">Browse</span>
                        </label>
                        {form.logoPreviews[pi] && (
                          <img
                            src={form.logoPreviews[pi]}
                            alt={`Logo Preview ${prod}`}
                            className="mt-3 h-24 w-24 rounded-md border object-cover shadow-sm"
                          />
                        )}
                      </div>

                      {/* UPI */}
                      {hasUpi && (
                        <div className="mt-4">
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Upload UPI QR (PNG/JPG){" "}
                            <span className="text-rose-600 font-medium">
                              * Mandatory (UPI selected)
                            </span>
                          </label>
                          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-rose-300 bg-rose-50/50 px-3 py-3 text-sm transition hover:bg-rose-50">
                            <span className="text-slate-700">Choose file</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => onUpiUpload(pi, e)}
                              disabled={form.done}
                              className="hidden"
                            />
                            <span className="text-slate-400">Browse</span>
                          </label>
                          {form.upiPreviews[pi] && (
                            <img
                              src={form.upiPreviews[pi]}
                              alt={`UPI QR Preview ${prod}`}
                              className="mt-3 h-24 w-24 rounded-md border object-cover shadow-sm"
                            />
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
