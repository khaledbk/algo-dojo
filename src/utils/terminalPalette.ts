import chalk from "chalk";

type PlaygroundColorMode = "dark" | "light";

type TextStyle = (value: string) => string;

type TerminalPalette = {
  mode: PlaygroundColorMode;
  chalk: {
    bannerBorder: TextStyle;
    bannerTitle: TextStyle;
    bannerSubtitle: TextStyle;
    section: TextStyle;
    titleBorder: TextStyle;
    titleText: TextStyle;
    description: TextStyle;
    label: TextStyle;
    value: TextStyle;
    prompt: TextStyle;
    menuIndex: TextStyle;
    menuLabel: TextStyle;
    success: TextStyle;
    warning: TextStyle;
    error: TextStyle;
    noteBullet: TextStyle;
    noteText: TextStyle;
    subdued: TextStyle;
    tableHeader: TextStyle;
    tableDivider: TextStyle;
    graphAxis: TextStyle;
    graphMeasured: TextStyle;
    graphExpected: TextStyle;
    graphOverlap: TextStyle;
    graphPalette: TextStyle[];
  };
  dashboard: {
    textColor: string;
    subduedTag: string;
    axisColor: string;
    menuItemColor: string;
    menuSelectedBackground: string;
    menuSelectedForeground: string;
    logTextColor: string;
    footerForeground: string;
    footerBackground: string;
    successTag: string;
    warningTag: string;
    infoTag: string;
  };
};

const isColorMode = (
  value: string | undefined,
): value is PlaygroundColorMode => {
  return value === "dark" || value === "light";
};

const readColorFgBgBackground = (
  env: NodeJS.ProcessEnv,
): number | undefined => {
  const raw = env.COLORFGBG;
  if (raw === undefined) {
    return undefined;
  }

  const parts = raw
    .split(";")
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isInteger(value));
  if (parts.length === 0) {
    return undefined;
  }

  return parts[parts.length - 1];
};

export const resolvePlaygroundColorMode = (
  env: NodeJS.ProcessEnv = process.env,
): PlaygroundColorMode => {
  const explicit = env.PLAYGROUND_COLOR_MODE?.trim().toLowerCase();
  if (isColorMode(explicit)) {
    return explicit;
  }

  const background = readColorFgBgBackground(env);
  if (background !== undefined) {
    return background <= 6 ? "dark" : "light";
  }

  return "dark";
};

export const buildTerminalPalette = (
  mode: PlaygroundColorMode,
): TerminalPalette => {
  if (mode === "light") {
    return {
      mode,
      chalk: {
        bannerBorder: chalk.blue,
        bannerTitle: chalk.bold.blue,
        bannerSubtitle: chalk.black,
        section: chalk.bold.blue,
        titleBorder: chalk.blue,
        titleText: chalk.bold.black,
        description: chalk.black,
        label: chalk.blue,
        value: chalk.black,
        prompt: chalk.bold.green,
        menuIndex: chalk.bold.blue,
        menuLabel: chalk.black,
        success: chalk.green,
        warning: chalk.red,
        error: chalk.red,
        noteBullet: chalk.magenta,
        noteText: chalk.black,
        subdued: chalk.black,
        tableHeader: chalk.bold.blue,
        tableDivider: chalk.black,
        graphAxis: chalk.black,
        graphMeasured: chalk.blue,
        graphExpected: chalk.magenta,
        graphOverlap: chalk.red,
        graphPalette: [
          chalk.blue,
          chalk.magenta,
          chalk.green,
          chalk.red,
          chalk.cyan,
          chalk.yellow,
          chalk.black,
          chalk.blueBright,
        ],
      },
      dashboard: {
        textColor: "black",
        subduedTag: "black-fg",
        axisColor: "black",
        menuItemColor: "black",
        menuSelectedBackground: "cyan",
        menuSelectedForeground: "black",
        logTextColor: "black",
        footerForeground: "white",
        footerBackground: "blue",
        successTag: "green-fg",
        warningTag: "red-fg",
        infoTag: "blue-fg",
      },
    };
  }

  return {
    mode,
    chalk: {
      bannerBorder: chalk.cyanBright,
      bannerTitle: chalk.bold.cyanBright,
      bannerSubtitle: chalk.whiteBright,
      section: chalk.bold.cyanBright,
      titleBorder: chalk.blueBright,
      titleText: chalk.bold.whiteBright,
      description: chalk.whiteBright,
      label: chalk.cyanBright,
      value: chalk.whiteBright,
      prompt: chalk.bold.greenBright,
      menuIndex: chalk.bold.yellowBright,
      menuLabel: chalk.whiteBright,
      success: chalk.greenBright,
      warning: chalk.yellowBright,
      error: chalk.redBright,
      noteBullet: chalk.magentaBright,
      noteText: chalk.white,
      subdued: chalk.white,
      tableHeader: chalk.bold.yellowBright,
      tableDivider: chalk.white,
      graphAxis: chalk.white,
      graphMeasured: chalk.cyanBright,
      graphExpected: chalk.yellowBright,
      graphOverlap: chalk.magentaBright,
      graphPalette: [
        chalk.cyanBright,
        chalk.yellowBright,
        chalk.greenBright,
        chalk.blueBright,
        chalk.magentaBright,
        chalk.redBright,
        chalk.whiteBright,
        chalk.cyan,
      ],
    },
    dashboard: {
      textColor: "white",
      subduedTag: "white-fg",
      axisColor: "white",
      menuItemColor: "white",
      menuSelectedBackground: "blue",
      menuSelectedForeground: "white",
      logTextColor: "white",
      footerForeground: "black",
      footerBackground: "cyan",
      successTag: "green-fg",
      warningTag: "yellow-fg",
      infoTag: "cyan-fg",
    },
  };
};

export const terminalPalette = buildTerminalPalette(
  resolvePlaygroundColorMode(),
);
