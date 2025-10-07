"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Badge } from "../../components/ui";
import OrderCardContainer from "../../components/OrderCard"; // aliasing UI component is fine
import WelcomeScreen from "../../components/WelcomeScreen";

import { CATALOG, isEmptyCol } from "../../components/order-helpers";

/* ========= helpers ========= */
const norm = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
const isInCatalog = (prod) =>
  CATALOG.some((c) => norm(prod).includes(norm(c.name)));
/* ========================== */

export default function PageForDetail() {
  const { customerNumber } = useParams();
  const phone = decodeURIComponent(customerNumber || "");

  const [openOrders, setOpenOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // per-order forms keyed by order_name
  const [forms, setForms] = useState({});
  const [expanded, setExpanded] = useState({}); // accordion control

  // per-order unknown products
  const [unknownByOrder, setUnknownByOrder] = useState({}); // { [order_name]: [product,...] }

  const updateForm = (orderName, updater) =>
    setForms((prev) => ({ ...prev, [orderName]: updater(prev[orderName]) }));

  /* ---- fetch orders (we DO NOT render submitted list) ---- */
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/get-order-by-phone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone }),
        });
        const data = await res.json();

        let open = [];
        if (Array.isArray(data.openOrders)) {
          open = data.openOrders;
        } else if (Array.isArray(data.orders)) {
          open = data.orders.filter((r) => isEmptyCol(r.logo_url));
        }

        setOpenOrders(open);

        // init forms
        const init = {};
        const expandInit = {};
        const unknownMap = {};

        open.forEach((o, idx) => {
          const products = (o.product_name || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          const iconsInit = products.map((p) => {
            const m = CATALOG.find((c) =>
              p.toLowerCase().includes(c.name.toLowerCase())
            );
            const n = m ? m.icons : 0;
            return n > 0 ? Array(n).fill("") : [];
          });

          // collect unknown products for THIS order only
          products.forEach((p) => {
            if (!isInCatalog(p)) {
              (unknownMap[o.order_name] ||= []).push(p);
            }
          });

          init[o.order_name] = {
            biz: o.business_name || "",
            products,
            iconsSelected: iconsInit,
            customIcons: {},
            logoFiles: {},
            logoPreviews: {}, // data URLs per product index
            upiFiles: {},
            upiPreviews: {},  // data URLs per product index
            customerNames: products.map(() => ""),
            consents: {},
            done: false,
            submitting: false,
          };
          expandInit[o.order_name] = idx === 0;
        });
        setForms(init);
        setExpanded(expandInit);
        setUnknownByOrder(unknownMap);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [phone]);

  /* ---- consent & state checks ---- */
  const isBusinessCard = (prod) =>
    CATALOG.filter((x) => x.icons === 0)
      .map((x) => x.name.toLowerCase())
      .some((n) => (prod || "").toLowerCase().includes(n));

  const needsConsentForIndex = (form, i) => {
    const prod = form.products[i] || "";
    if (!isBusinessCard(prod)) return false;
    const hasLogo = Boolean(form.logoFiles[i]);
    const hasName = (form.customerNames[i] || "").trim() !== "";
    return hasLogo || hasName;
  };

  const upiMissingForIndex = (form, i) => {
    const choseUPI = (form.iconsSelected[i] || []).includes("UPI");
    if (!choseUPI) return false;
    return !form.upiFiles[i];
  };

  const allRequiredConsentsOk = Object.entries(forms).every(([_, form]) =>
    form
      ? form.products.every(
          (__, i) => !needsConsentForIndex(form, i) || !!form.consents[i]
        )
      : true
  );

  const allUpiOk = Object.entries(forms).every(([_, form]) =>
    form ? form.products.every((__, i) => !upiMissingForIndex(form, i)) : true
  );

  const anySubmitting = Object.values(forms).some((f) => f?.submitting);
  const allDoneOrEmpty =
    openOrders.length === 0 || Object.values(forms).every((f) => f?.done);

  /* ---- order-specific handlers (UI stays unchanged) ---- */
  const makeHandlers = (orderName) => ({
    onBizChange: (v) => updateForm(orderName, (f) => ({ ...f, biz: v })),
    onIconChange: (pi, ii, value) =>
      updateForm(orderName, (f) => {
        const next = { ...f };
        const arr = [...next.iconsSelected[pi]];
        if (value === "UPI" && arr.includes("UPI") && arr[ii] !== "UPI") return next;
        arr[ii] = value;
        next.iconsSelected[pi] = arr;
        if (value !== "Other") {
          const c = { ...next.customIcons };
          delete c[`${pi}-${ii}`];
          next.customIcons = c;
        }
        return next;
      }),
    onCustomIconChange: (pi, ii, v) =>
      updateForm(orderName, (f) => {
        const next = { ...f };
        next.customIcons = { ...next.customIcons, [`${pi}-${ii}`]: v };
        const arr = [...next.iconsSelected[pi]];
        arr[ii] = v;
        next.iconsSelected[pi] = arr;
        return next;
      }),
    onLogoUpload: (pi, e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () =>
        updateForm(orderName, (f) => ({
          ...f,
          logoFiles: { ...f.logoFiles, [pi]: file },
          logoPreviews: { ...f.logoPreviews, [pi]: r.result }, // store data URL preview
        }));
      r.readAsDataURL(file);
    },
    onUpiUpload: (pi, e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () =>
        updateForm(orderName, (f) => ({
          ...f,
          upiFiles: { ...f.upiFiles, [pi]: file },
          upiPreviews: { ...f.upiPreviews, [pi]: r.result }, // store data URL preview
        }));
      r.readAsDataURL(file);
    },
    onNameChange: (pi, v) =>
      updateForm(orderName, (f) => {
        const arr = [...f.customerNames];
        arr[pi] = v;
        return { ...f, customerNames: arr };
      }),
    onToggleConsent: (pi) =>
      updateForm(orderName, (f) => ({
        ...f,
        consents: { ...f.consents, [pi]: !f.consents[pi] },
      })),
    expanded: !!expanded[orderName],
    toggleExpanded: () =>
      setExpanded((prev) => ({ ...prev, [orderName]: !prev[orderName] })),
  });

  /* ---- SAVE ALL (JSON + data-URL to /api/update-business-shopify) ---- */
  const handleSaveAll = async () => {
    if (!allRequiredConsentsOk) {
      alert(
        "Please accept consent for Business Card items where you entered a name or uploaded a logo."
      );
      return;
    }
    if (!allUpiOk) {
      alert("If you select UPI, uploading a UPI QR code is mandatory.");
      return;
    }

    for (const ord of openOrders) {
      const name = ord.order_name;
      const form = forms[name];
      if (!form || form.done) continue;

      try {
        updateForm(name, (f) => ({ ...f, submitting: true }));

        // Build products payload (icons + optional logo/upi data URLs)
        const productsPayload = (form.products || []).map((prod, pi) => {
          const icons = (form.iconsSelected[pi] || []).map((v) =>
            (v ?? "").toString().trim()
          );
          const p = { product_name: prod, icons };
          const logoDataUrl = form.logoPreviews[pi];
          const upiDataUrl = form.upiPreviews[pi];
          if (logoDataUrl) p.logo_url = logoDataUrl;   // data URL -> server uploads to S3
          if (upiDataUrl) p.confirm_img = upiDataUrl;  // data URL -> server uploads to S3
          return p;
        });

        const payload = {
          orderId: name,
          businessName: form.biz,
          customerNames: form.customerNames,
          products: productsPayload,
        };

        const res = await fetch("/api/update-business-shopify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (data.success) {
          updateForm(name, (f) => ({ ...f, submitting: false, done: true }));
          setOpenOrders((prev) => prev.filter((o) => o.order_name !== name));
        } else {
          updateForm(name, (f) => ({ ...f, submitting: false }));
          alert(
            `❌ Failed to save order ${name}: ${data.message || "Unknown error"}`
          );
        }
      } catch (e) {
        console.error(e);
        updateForm(name, (f) => ({ ...f, submitting: false }));
        alert(`❌ Error saving order ${name}`);
      }
    }
  };

  const canSave =
    !anySubmitting && !allDoneOrEmpty && allRequiredConsentsOk && allUpiOk;

  const statusText = (() => {
    if (anySubmitting) return "Saving… please wait";
    if (!allRequiredConsentsOk)
      return "Accept consent for Business Card items where you added a name or logo.";
    if (!allUpiOk) return "If UPI is selected, uploading a UPI QR is required.";
    return `Ready to save ${openOrders.length} open ${
      openOrders.length > 1 ? "orders" : "order"
    }.`;
  })();

  if (loading) {
    return (
      <>
        <WelcomeScreen customerNumber={customerNumber} />
        <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_60%)]">
          <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-sky-500 to-fuchsia-500" />
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500 shadow animate-pulse">
              Loading…
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <WelcomeScreen customerNumber={customerNumber} />

      <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_60%)]">
        <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-sky-500 to-fuchsia-500" />

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 p-5 sm:p-6 shadow-xl shadow-slate-200/50">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                About your business
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Your registered number is{" "}
                <span className="font-semibold text-slate-900">{phone}</span>
              </p>
            </div>
            {openOrders.length > 0 && (
              <Badge>
                {openOrders.length} open{" "}
                {openOrders.length > 1 ? "orders" : "order"}
              </Badge>
            )}
          </div>

          {openOrders.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow">
              Looks like you’ve already submitted details for all your recent
              orders on this number.
            </div>
          )}

          <div className="space-y-5">
            {openOrders.map((o) => (
              <OrderCardContainer
                key={o.order_name}
                order={o}
                form={forms[o.order_name]}
                unknownProducts={unknownByOrder[o.order_name] || []}
                supportNumber="+919424498204"
                {...makeHandlers(o.order_name)}
              />
            ))}
          </div>
        </div>

        {openOrders.length > 0 && (
          <div className="sticky bottom-0 z-20 border-t border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="w-full flex-1 text-xs sm:text-sm text-slate-600">
                  {statusText}
                </div>

                <button
                  type="button"
                  onClick={handleSaveAll}
                  disabled={!canSave}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-sky-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-300/40 transition-all hover:scale-105 hover:from-indigo-700 hover:via-sky-700 hover:to-fuchsia-700 disabled:cursor-not-allowed disabled:scale-100 disabled:from-slate-300 disabled:via-slate-300 disabled:to-slate-300"
                >
                  <svg className="h-4 w-4 opacity-90" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M3 4.5A1.5 1.5 0 014.5 3h7.879a1.5 1.5 0 011.06.44l3.121 3.12A1.5 1.5 0 0117 7.622V15.5A1.5 1.5 0 0115.5 17h-11A1.5 1.5 0 013 15.5v-11zM12 3v4h4" />
                  </svg>
                  {allDoneOrEmpty ? "All Details Saved" : anySubmitting ? "Saving…" : "Save Details"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
