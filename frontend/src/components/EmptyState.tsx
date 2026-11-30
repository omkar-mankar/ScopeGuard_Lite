import React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      className="card"
      style={{
        textAlign: "center",
        padding: "40px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
      }}
    >
      {icon && (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "12px",
            background: "var(--color-primary-soft)",
            color: "var(--color-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </div>
      )}
      <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--color-navy)" }}>{title}</h3>
      <p style={{ margin: 0, maxWidth: "420px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
        {description}
      </p>
      {action && <div style={{ marginTop: "6px" }}>{action}</div>}
    </div>
  );
}
