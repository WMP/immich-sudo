# Invariants: appearance

17. No visible sudo marking, no sudo mode. The gateway refuses to start a session, and ends a running one, if it cannot inject into the HTML.
    In the browser, the script sets `immich_is_authenticated` only after the bar, title and style are active.
    This protects an honest operator from mistakes. It is not a control against an operator who changes the page.
18. The bar shows the target name, the time left and "Return" on every page. It survives client-side navigation.
19. Insert names as text, never as HTML.
