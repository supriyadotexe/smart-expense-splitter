import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import PreviewCard from "../components/ui/PreviewCard";
import logo from "../assets/logo.png";

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <main className="landing-shell">
            <section className="landing-content">
                <div className="landing-grid">
                    <div className="landing-copy-block">
                        <div className="landing-kicker animate-fade-in-up">
                            Smart expense splitter
                        </div>

                        <div className="flex items-center justify-center lg:justify-start gap-4 mt-2 animate-fade-in-up [animation-delay:300ms]">
                            <h1 className="landing-title !py-0">BillBuddy</h1>
                            <img src={logo} alt="BillBuddy" className="h-20 w-20 sm:h-24 sm:w-24 object-cover" />
                        </div>

                        <h2 className="landing-subtitle animate-fade-in-up [animation-delay:650ms]">
                            The smarter way to split, track, and settle.
                        </h2>

                        <p className="landing-copy animate-fade-in-up [animation-delay:950ms]">
                            BillBuddy handles the math, so you can focus on the moments that matter.
                        </p>

                        <div className="landing-actions animate-fade-in-up [animation-delay:1250ms]">
                            <Button variant="primary" className="min-w-[200px]" onClick={() => navigate("/auth")}>Get Started</Button>
                        </div>

                        <div className="landing-badges animate-fade-in-up [animation-delay:1450ms]">
                            <Badge>Auto-balance groups</Badge>
                            <Badge>Track every payment</Badge>
                            <Badge>Settle in one tap</Badge>
                        </div>
                    </div>

                    <div className="landing-preview animate-slide-in-right [animation-delay:500ms]" id="landing-preview">
                        <PreviewCard
                            items={[
                                {
                                    title: "You paid the bill",
                                    subtitle: "Dinner, drinks, tip",
                                    amount: "$128.40",
                                },
                                {
                                    title: "Ava owes you",
                                    subtitle: "Shared equally",
                                    amount: "$42.80",
                                },
                                {
                                    title: "Noah owes you",
                                    subtitle: "Pending transfer",
                                    amount: "$42.80",
                                },
                            ]}
                        />
                    </div>
                </div>
            </section>
        </main>
    );
}