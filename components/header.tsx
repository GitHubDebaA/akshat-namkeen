"use client";

import Container from "./Container";
import Logo from "./Logo";
import HeaderActions from "./HeaderActions";

export default function Header() {
    return (
        <header className="relative z-40 border-b border-obsidian/[0.07] bg-white/95 backdrop-blur-md">
            <Container className="flex h-16 items-center justify-between gap-4">
                <Logo />
                <HeaderActions />
            </Container>
        </header>
    );
}