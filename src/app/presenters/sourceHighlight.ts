import chalk from "chalk";
import { extname } from "node:path";
import type { ThemedToken } from "@shikijs/types";
import {
  bundledLanguages,
  bundledThemes,
  codeToTokens,
  type BundledLanguage,
  type BundledTheme,
} from "shiki";
import { resolvePlaygroundColorMode } from "@/utils/terminalPalette";

type SourceColorMode = ReturnType<typeof resolvePlaygroundColorMode>;

// Cap syntax highlighting to 256-color ANSI. Some terminals misrender
// truecolor 38;2 sequences inside the Ink dashboard and show cyan fills.
const sourceChalkLevel = (chalk.level === 0 ? 2 : Math.min(chalk.level, 2)) as
  | 0
  | 1
  | 2;
const sourceChalk = new chalk.Instance({ level: sourceChalkLevel });

const DEFAULT_THEME_BY_MODE = {
  dark: "dark-plus",
  light: "light-plus",
} satisfies Record<SourceColorMode, BundledTheme>;

const LANGUAGE_BY_EXTENSION: Record<string, BundledLanguage> = {
  ".bash": "bash",
  ".c": "c",
  ".cjs": "javascript",
  ".cpp": "cpp",
  ".css": "css",
  ".cts": "typescript",
  ".csv": "csv",
  ".html": "html",
  ".java": "java",
  ".js": "javascript",
  ".json": "json",
  ".jsonc": "jsonc",
  ".jsx": "jsx",
  ".md": "markdown",
  ".mdx": "mdx",
  ".mjs": "javascript",
  ".mts": "typescript",
  ".php": "php",
  ".py": "python",
  ".scss": "scss",
  ".sh": "bash",
  ".sql": "sql",
  ".ts": "typescript",
  ".tsx": "tsx",
  ".xml": "xml",
  ".yaml": "yaml",
  ".yml": "yaml",
  ".zsh": "zsh",
};

const normalizeHexColor = (value: string): string => {
  return value.length === 9 ? value.slice(0, 7) : value;
};

const renderTokenToAnsi = (token: ThemedToken): string => {
  let rendered = token.content;

  if (token.color !== undefined) {
    rendered = sourceChalk.hex(normalizeHexColor(token.color))(rendered);
  }

  if (token.fontStyle !== undefined && token.fontStyle !== 0) {
    if ((token.fontStyle & 1) !== 0) {
      rendered = sourceChalk.italic(rendered);
    }
    if ((token.fontStyle & 2) !== 0) {
      rendered = sourceChalk.bold(rendered);
    }
    if ((token.fontStyle & 4) !== 0) {
      rendered = sourceChalk.underline(rendered);
    }
  }

  return rendered;
};

export const detectSourceLanguage = (
  sourcePath: string,
): BundledLanguage | undefined => {
  const lower = sourcePath.trim().toLowerCase();
  const extension = extname(lower);
  const directMatch =
    extension.length > 0 ? LANGUAGE_BY_EXTENSION[extension] : undefined;

  if (directMatch !== undefined) {
    return directMatch;
  }

  if (lower in bundledLanguages) {
    return lower as BundledLanguage;
  }

  return undefined;
};

export const resolveReadSourceTheme = (
  colorMode: SourceColorMode,
  env: NodeJS.ProcessEnv = process.env,
): BundledTheme => {
  const scoped = env[
    colorMode === "dark"
      ? "PLAYGROUND_CODE_THEME_DARK"
      : "PLAYGROUND_CODE_THEME_LIGHT"
  ]
    ?.trim()
    .toLowerCase();
  const shared = env.PLAYGROUND_CODE_THEME?.trim().toLowerCase();

  for (const candidate of [scoped, shared]) {
    if (candidate !== undefined && candidate in bundledThemes) {
      return candidate as BundledTheme;
    }
  }

  return DEFAULT_THEME_BY_MODE[colorMode];
};

export const highlightSourceForReadMode = async (options: {
  path: string;
  code: string;
  colorMode?: SourceColorMode;
  theme?: BundledTheme;
}): Promise<string> => {
  const language = detectSourceLanguage(options.path);
  if (language === undefined) {
    return options.code;
  }

  const theme =
    options.theme ??
    resolveReadSourceTheme(
      options.colorMode ?? resolvePlaygroundColorMode(process.env),
    );
  const { tokens } = await codeToTokens(options.code, {
    lang: language,
    theme,
  });

  const rendered = tokens
    .map((line) => line.map((token) => renderTokenToAnsi(token)).join(""))
    .join("\n");

  if (options.code.endsWith("\n") && !rendered.endsWith("\n")) {
    return `${rendered}\n`;
  }

  return rendered;
};
