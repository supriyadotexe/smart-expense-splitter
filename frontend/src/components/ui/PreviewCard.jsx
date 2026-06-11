export default function PreviewCard({
    label = "Live split",
    pill = "3 friends · dinner",
    totalValue = "$128.40",
    totalCaption = "Settled in one tap",
    items = [],
    footerLabel = "Net balance",
    footerValue = "Ready to settle",
}) {
    return (
        <div className="landing-preview-card animate-float">
            <div className="landing-preview-glow" />

            <div className="preview-header">
                <div>
                    <div className="preview-label">{label}</div>
                    <div className="preview-pill">{pill}</div>
                </div>

                <div className="preview-total">
                    <div className="preview-total-value">{totalValue}</div>
                    <div className="preview-total-caption">{totalCaption}</div>
                </div>
            </div>

            <div className="preview-list">
                {items.map((it, idx) => (
                    <div
                        className="preview-item animate-fade-in-up"
                        key={idx}
                        style={{ animationDelay: `${800 + idx * 150}ms` }}
                    >
                        <div>
                            <div className="preview-item-title">{it.title}</div>
                            <div className="preview-item-subtitle">{it.subtitle}</div>
                        </div>
                        <div className="preview-amount">{it.amount}</div>
                    </div>
                ))}
            </div>

            <div className="preview-footer animate-scale-in [animation-delay:1300ms]">
                <span className="preview-footer-label">{footerLabel}</span>
                <span className="preview-footer-value">{footerValue}</span>
            </div>

            <div className="preview-rings" />
        </div>
    );
}
