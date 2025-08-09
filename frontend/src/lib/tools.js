// --- Tool Implementations ---

export function sum({ num1, num2 }) {
  return num1 + num2;
}

export function prime({ num }) {
  if (num < 2) return false;
  for (let i = 2; i <= Math.sqrt(num); i++) if (num % i === 0) return false;
  return true;
}

export function palindrome({ text }) {
  const clean = text.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return clean === clean.split("").reverse().join("");
}

export function factorial({ n }) {
  if (n < 0) return "Factorial not defined for negative numbers.";
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function reverseString({ text }) {
  return text.split("").reverse().join("");
}

export async function getWeather({ city }) {
  const apiKey = process.env.NEXT_PUBLIC_WEATHER_API_KEY || "";
  if (!apiKey) return "Weather API key not set.";

  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`
  );

  const data = await response.json();
  if (data.cod !== 200) return `Weather not found for ${city}.`;

  return `Weather in ${city}: ${data.weather[0].description}, temperature ${data.main.temp}°C.`;
}

// --- Declarations ---

export const sumDeclaration = {
  name: "sum",
  description: "Get the sum of 2 numbers",
  parameters: {
    type: "OBJECT",
    properties: {
      num1: {
        type: "NUMBER",
        description: "First number for addition, e.g., 10",
      },
      num2: {
        type: "NUMBER",
        description: "Second number for addition, e.g., 10",
      },
    },
    required: ["num1", "num2"],
  },
};

export const primeDeclaration = {
  name: "prime",
  description: "Check if a number is prime",
  parameters: {
    type: "OBJECT",
    properties: {
      num: {
        type: "NUMBER",
        description: "Number to check, e.g., 13",
      },
    },
    required: ["num"],
  },
};

export const palindromeDeclaration = {
  name: "palindrome",
  description: "Check if a string is a palindrome",
  parameters: {
    type: "OBJECT",
    properties: {
      text: {
        type: "STRING",
        description: "Text to check, e.g., 'madam'",
      },
    },
    required: ["text"],
  },
};

export const factorialDeclaration = {
  name: "factorial",
  description: "Calculate the factorial of a number",
  parameters: {
    type: "OBJECT",
    properties: {
      n: {
        type: "NUMBER",
        description: "Number to calculate factorial for, e.g., 5",
      },
    },
    required: ["n"],
  },
};

export const reverseStringDeclaration = {
  name: "reverseString",
  description: "Reverse a given string",
  parameters: {
    type: "OBJECT",
    properties: {
      text: {
        type: "STRING",
        description: "Text to reverse, e.g., 'hello'",
      },
    },
    required: ["text"],
  },
};

export const weatherDeclaration = {
  name: "getWeather",
  description: "Get the current weather of any city like delhi, new york, etc.",
  parameters: {
    type: "OBJECT",
    properties: {
      city: {
        type: "STRING",
        description: "City name, e.g., New York",
      },
    },
    required: ["city"],
  },
};

export const availableTools = {
  sum,
  prime,
  palindrome,
  factorial,
  reverseString,
  getWeather,
};

export const functionDeclarations = [
  sumDeclaration,
  primeDeclaration,
  palindromeDeclaration,
  factorialDeclaration,
  reverseStringDeclaration,
  weatherDeclaration,
];