import React from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Phone } from "lucide-react";
import { waLink, telLink, NAVY, GRAY } from "../utils/biz";

export type AttItem = { id: string; name: string; owner: string; phone: string; note: string };

export default function Attention({ title, color, items, total, to, wa }: { title: string; color: string; items: AttItem[]; total: number; to: string; wa: (i: AttItem) => string }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", borderTop: `3px solid ${color}`, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: NAVY }}>{title} <span style={{ color, fontWeight: 900 }}>{total}</span></h3>
        {total > 0 && <Link to={to} style={{ fontSize: 12, fontWeight: 700, color, textDecoration: "none" }}>See all</Link>}
      </div>
      {items.length === 0 ? <p style={{ margin: 0, fontSize: 12, color: GRAY }}>Nobody here. Good.</p> : items.map(i => (
        <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: "1px solid #F3F4F6" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: NAVY, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.name}</div>
            <div style={{ fontSize: 11, color: GRAY, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.owner} · {i.note}</div>
          </div>
          {waLink(i.phone) && <a href={waLink(i.phone, wa(i))} target="_blank" rel="noreferrer" title="WhatsApp" style={{ color: "#25D366", display: "flex" }}><MessageCircle size={18} /></a>}
          {telLink(i.phone) && <a href={telLink(i.phone)} title="Call" style={{ color: NAVY, display: "flex" }}><Phone size={17} /></a>}
        </div>
      ))}
    </div>
  );
}