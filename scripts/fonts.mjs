// PDF 用フォントを .cache/fonts に生成する（python3 が必要。fonttools は専用の仮想環境に入れる）
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { FONTS, loadLocale, pdfStrings, ROOT } from "./common.mjs";

const venv = `${ROOT}.cache/venv`;
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" });
mkdirSync(`${ROOT}.cache`, { recursive: true });
if (!existsSync(`${venv}/bin/python`)) run("python3", "-m", "venv", venv);
run(`${venv}/bin/python`, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "fonttools==4.69.1");

const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString("en-US", { month: "long" })).join("");
const fixed = ["ja", "en", "zh"].flatMap((l) => Object.values(pdfStrings(loadLocale(l)))).join("") + months + "0123456789, ()年月日火水木金土";
writeFileSync(`${ROOT}.cache/fixed.txt`, fixed);
rmSync(FONTS, { recursive: true, force: true });
run(`${venv}/bin/python`, `${ROOT}scripts/build-fonts.py`, `${ROOT}fonts`, FONTS, `${ROOT}.cache/fixed.txt`);
