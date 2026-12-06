"use client";

import { LogOut } from "lucide-react";

export default function AdminExitButton() {
    function confirmExit() {
        if (window.confirm("Return to the main site? Any unsaved admin page changes may be lost.")) {
            window.location.assign("/");
        }
    }

    return (
        <button
            type="button"
            onClick={confirmExit}
            aria-label="Exit admin panel"
            title="Exit admin panel"
            className="ml-auto rounded p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
            <LogOut aria-hidden="true" size={17} />
        </button>
    );
}
