const INT_MAX = 2 ** 31 - 1;
const INT_MIN = -(2 ** 31);

export const stringToIntAtoi = (text: string): number => {
  let index = 0;
  while (index < text.length && text[index] === " ") {
    index += 1;
  }

  let sign = 1;
  if (index < text.length && (text[index] === "+" || text[index] === "-")) {
    sign = text[index] === "-" ? -1 : 1;
    index += 1;
  }

  let result = 0;
  while (index < text.length) {
    const digit = text.charCodeAt(index) - 48;
    if (digit < 0 || digit > 9) {
      break;
    }
    result = result * 10 + digit;
    if (sign * result > INT_MAX) {
      return INT_MAX;
    }
    if (sign * result < INT_MIN) {
      return INT_MIN;
    }
    index += 1;
  }

  return sign * result;
};
