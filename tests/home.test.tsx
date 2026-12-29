import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Home } from "@/components/home";
import { DRAWINGS } from "@/lib/lessons";
import { fresh } from "@/lib/progress";

const home = (asks: boolean) => renderToStaticMarkup(<Home progress={fresh()} lang="en-IN" own={false} live asks={asks} onPick={() => {}} onLang={() => {}} onSetup={() => {}} onHow={() => {}} />);
test("without the switch the first page has nothing to type in, and still offers a drawing and all the others", () => {
  const page = home(false); expect(page).not.toMatch(/<input(?![^>]*aria-hidden="true")|<form|Say or type|role="status"/); expect(page).toContain("Start here"); for (const d of DRAWINGS) expect(page).toContain(d.title);
});
test("with the switch they can say what they want to draw", () => { expect(home(true)).toMatch(/<input[^>]*placeholder="Say or type an idea"/); });
