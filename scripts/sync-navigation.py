"""Update the shared static main menu after adding or moving a site page."""

from html import escape
from pathlib import Path
from posixpath import relpath
import re
from urllib.parse import urlsplit


DIST = Path(__file__).resolve().parents[1] / "docs"
MAIN_NAV = re.compile(r'<nav\b[^>]*id="navigation"[^>]*>.*?</nav>', re.DOTALL)
GROUPS = (
    (
        "Our story",
        (
            ("About HC2M", "about.html"),
            ("Meet the team", "about.html#meet-the-team"),
            ("North Lanarkshire areas", "about.html#coverage"),
            ("Coatbridge property guide", "areas/coatbridge/"),
            ("Airdrie property guide", "areas/airdrie/"),
        ),
    ),
    (
        "Properties",
        (
            ("All properties", "properties.html"),
            ("My shortlist", "properties.html#shortlist"),
            ("Homes for sale", "properties.html?kind=sale#homes"),
            ("Selling your home", "selling/"),
            ("Free house valuation", "valuations/coatbridge/"),
        ),
    ),
    (
        "Lettings",
        (
            ("Homes to rent", "properties.html?kind=rent#homes"),
            ("Guide to renting", "properties.html#renters"),
            ("Landlord services", "landlords.html"),
            ("Full property management", "property-management/"),
            ("Free rental valuation", "contact.html?type=rental#enquiry-panel"),
        ),
    ),
    (
        "Mortgages",
        (
            ("Mortgage consultations", "mortgages/"),
            ("First-time buyers", "mortgages/#first-time-buyers"),
            ("Moving or remortgaging", "mortgages/#remortgaging"),
            ("Free mortgage consultation", "contact.html?type=mortgage#enquiry-panel"),
        ),
    ),
    (
        "Contact",
        (
            ("Contact our Coatbridge office", "contact.html"),
            ("Property alerts", "contact.html?type=alerts#enquiry-panel"),
            ("Customer reviews", "index.html#reviews"),
        ),
    ),
)


def render_link(label, url, page):
    target = urlsplit(url)
    relative = relpath(target.path, page.parent.as_posix())
    if target.path.endswith("/"):
        relative += "/"
    href = relative + url[len(target.path):]
    file = target.path + "index.html" if target.path.endswith("/") else target.path
    is_current = file == page.as_posix() and not (target.query or target.fragment)
    current = ' aria-current="page"' if is_current else ''
    return f'<a href="{escape(href)}"{current}>{escape(label)}</a>', is_current


def render_group(group, page):
    label, destinations = group
    items = [render_link(*destination, page) for destination in destinations]
    current = ' nav-section-current' if any(active for _, active in items) else ''
    return (
        f'    <details class="nav-group{current}" name="main-navigation">',
        f'      <summary>{escape(label)}</summary>',
        '      <ul class="nav-panel">',
        *(f'        <li>{link}</li>' for link, _ in items),
        '      </ul>',
        '    </details>',
    )


def render_nav(page):
    home, _ = render_link("HC2M Properties home", "index.html", page)
    image = relpath("assets/hc2m-logo.webp", page.parent.as_posix())
    logo = home.replace(">HC2M Properties home<", f'><img src="{image}" alt="HC2M Properties home" width="400" height="201"><')
    insurance, _ = render_link("Insurance", "insurance/", page)
    lines = [
        '<nav id="navigation" aria-label="Main menu">',
        '  <div class="nav-side">',
        *(line for group in GROUPS[:3] for line in render_group(group, page)),
        '  </div>',
        f'  <div class="nav-logo">{logo}</div>',
        '  <div class="nav-side">',
        *render_group(GROUPS[3], page),
        f'    {insurance}',
        *render_group(GROUPS[4], page),
        '  </div>',
        '</nav>',
    ]
    return '\n'.join(lines)


def main():
    for path in sorted(DIST.rglob("*.html")):
        original = path.read_text(encoding="utf-8")
        updated, hits = MAIN_NAV.subn(lambda _: render_nav(path.relative_to(DIST)), original)
        if hits != 1:
            raise ValueError(f"Expected one main menu in {path}")
        if updated != original:
            path.write_text(updated, encoding="utf-8")


if __name__ == "__main__":
    main()
