const PARTITIONS = {
  0: { companyPrefixDigits: 12, companyPrefixBits: 40, serialReferenceDigits: 5, serialReferenceBits: 18 },
  1: { companyPrefixDigits: 11, companyPrefixBits: 37, serialReferenceDigits: 6, serialReferenceBits: 21 },
  2: { companyPrefixDigits: 10, companyPrefixBits: 34, serialReferenceDigits: 7, serialReferenceBits: 24 },
  3: { companyPrefixDigits: 9, companyPrefixBits: 30, serialReferenceDigits: 8, serialReferenceBits: 28 },
  4: { companyPrefixDigits: 8, companyPrefixBits: 27, serialReferenceDigits: 9, serialReferenceBits: 31 },
  5: { companyPrefixDigits: 7, companyPrefixBits: 24, serialReferenceDigits: 10, serialReferenceBits: 34 },
  6: { companyPrefixDigits: 6, companyPrefixBits: 20, serialReferenceDigits: 11, serialReferenceBits: 38 }
};

const PARTITION_BY_COMPANY_PREFIX_DIGITS = Object.fromEntries(
  Object.entries(PARTITIONS).map(([partition, data]) => [data.companyPrefixDigits, Number(partition)])
);

const elements = {
  analyzerInput: document.getElementById("analyzerInput"),
  companyPrefixLength: document.getElementById("companyPrefixLength"),
  filterValue: document.getElementById("filterValue"),
  analyzeBtn: document.getElementById("analyzeBtn"),
  clearBtn: document.getElementById("clearBtn"),
  loadDemoBtn: document.getElementById("loadDemoBtn"),
  statusBox: document.getElementById("statusBox"),
  detectedType: document.getElementById("detectedType"),
  ssccOutput: document.getElementById("ssccOutput"),
  epcOutput: document.getElementById("epcOutput"),
  checkDigitOutput: document.getElementById("checkDigitOutput"),
  companyPrefixOutput: document.getElementById("companyPrefixOutput"),
  serialReferenceOutput: document.getElementById("serialReferenceOutput"),
  filterOutput: document.getElementById("filterOutput"),
  partitionOutput: document.getElementById("partitionOutput"),
  pureUriOutput: document.getElementById("pureUriOutput"),
  tagUriOutput: document.getElementById("tagUriOutput")
};

function cleanInput(value) {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

function onlyDigits(value) {
  return /^\d+$/.test(value);
}

function isHex(value) {
  return /^[0-9A-F]+$/i.test(value);
}

function leftPad(value, length) {
  return String(value).padStart(length, "0");
}

function calculateSsccCheckDigit(base17) {
  if (!/^\d{17}$/.test(base17)) {
    throw new Error("SSCC base must be exactly 17 digits.");
  }

  let sum = 0;
  const reversed = base17.split("").reverse();

  for (let index = 0; index < reversed.length; index += 1) {
    const digit = Number(reversed[index]);
    sum += digit * (index % 2 === 0 ? 3 : 1);
  }

  return String((10 - (sum % 10)) % 10);
}

function validateSscc(sscc) {
  if (!/^\d{18}$/.test(sscc)) {
    return { valid: false, message: "SSCC must be exactly 18 digits." };
  }

  const expected = calculateSsccCheckDigit(sscc.slice(0, 17));
  const actual = sscc.slice(17);

  if (expected !== actual) {
    return {
      valid: false,
      message: `Invalid SSCC check digit. Expected ${expected}, got ${actual}.`
    };
  }

  return { valid: true, message: "Valid SSCC check digit." };
}

function bitsToHex(bits) {
  const hex = BigInt(`0b${bits}`).toString(16).toUpperCase();
  return leftPad(hex, 24);
}

function hexToBits(hex) {
  const bits = BigInt(`0x${hex}`).toString(2);
  return leftPad(bits, 96);
}

function numberToBits(value, bitLength, fieldName) {
  const number = BigInt(value);
  const maxValue = (1n << BigInt(bitLength)) - 1n;

  if (number > maxValue) {
    throw new Error(`${fieldName} is too large for ${bitLength} bits.`);
  }

  return leftPad(number.toString(2), bitLength);
}

function buildUris(filterValue, companyPrefix, serialReference) {
  return {
    pureUri: `urn:epc:id:sscc:${companyPrefix}.${serialReference}`,
    tagUri: `urn:epc:tag:sscc-96:${filterValue}.${companyPrefix}.${serialReference}`
  };
}

function encodeSsccToEpc(sscc, companyPrefixDigits, filterValue) {
  const validation = validateSscc(sscc);
  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const partition = PARTITION_BY_COMPANY_PREFIX_DIGITS[companyPrefixDigits];

  if (partition === undefined) {
    throw new Error("Company Prefix Length must be between 6 and 12 digits.");
  }

  const partitionData = PARTITIONS[partition];

  const extensionDigit = sscc.slice(0, 1);
  const companyPrefix = sscc.slice(1, 1 + companyPrefixDigits);
  const serialReferenceWithoutExtension = sscc.slice(1 + companyPrefixDigits, 17);
  const serialReference = `${extensionDigit}${serialReferenceWithoutExtension}`;

  if (serialReference.length !== partitionData.serialReferenceDigits) {
    throw new Error(`Serial Reference must be ${partitionData.serialReferenceDigits} digits for this partition.`);
  }

  const headerBits = "00110001";
  const filterBits = numberToBits(filterValue, 3, "Filter value");
  const partitionBits = numberToBits(partition, 3, "Partition");
  const companyPrefixBits = numberToBits(companyPrefix, partitionData.companyPrefixBits, "Company Prefix");
  const serialReferenceBits = numberToBits(serialReference, partitionData.serialReferenceBits, "Serial Reference");
  const reservedBits = "0".repeat(24);

  const epcHex = bitsToHex(
    headerBits +
    filterBits +
    partitionBits +
    companyPrefixBits +
    serialReferenceBits +
    reservedBits
  );

  return {
    sscc,
    epcHex,
    checkDigit: sscc.slice(17),
    companyPrefix,
    serialReference,
    filterValue,
    partition,
    ...buildUris(filterValue, companyPrefix, serialReference)
  };
}

function decodeEpcToSscc(epcHex) {
  if (!/^[0-9A-F]{24}$/i.test(epcHex)) {
    throw new Error("EPC SSCC-96 HEX must be exactly 24 hex characters.");
  }

  const bits = hexToBits(epcHex);
  const header = bits.slice(0, 8);

  if (header !== "00110001") {
    throw new Error("Unsupported EPC header. This tool currently supports SSCC-96 only.");
  }

  const filterValue = Number.parseInt(bits.slice(8, 11), 2);
  const partition = Number.parseInt(bits.slice(11, 14), 2);
  const partitionData = PARTITIONS[partition];

  if (!partitionData) {
    throw new Error("Invalid SSCC-96 partition value.");
  }

  let position = 14;
  const companyPrefixBits = bits.slice(position, position + partitionData.companyPrefixBits);
  position += partitionData.companyPrefixBits;

  const serialReferenceBits = bits.slice(position, position + partitionData.serialReferenceBits);
  position += partitionData.serialReferenceBits;

  const reservedBits = bits.slice(position);

  const companyPrefix = leftPad(
    BigInt(`0b${companyPrefixBits}`).toString(10),
    partitionData.companyPrefixDigits
  );

  const serialReference = leftPad(
    BigInt(`0b${serialReferenceBits}`).toString(10),
    partitionData.serialReferenceDigits
  );

  const extensionDigit = serialReference.slice(0, 1);
  const serialReferenceWithoutExtension = serialReference.slice(1);
  const base17 = `${extensionDigit}${companyPrefix}${serialReferenceWithoutExtension}`;
  const checkDigit = calculateSsccCheckDigit(base17);
  const sscc = `${base17}${checkDigit}`;

  return {
    sscc,
    epcHex: epcHex.toUpperCase(),
    checkDigit,
    companyPrefix,
    serialReference,
    filterValue,
    partition,
    reservedBits,
    ...buildUris(filterValue, companyPrefix, serialReference)
  };
}

function setStatus(message, type = "neutral") {
  elements.statusBox.textContent = message;
  elements.statusBox.className = `status ${type}`;
}

function resetResults() {
  const resultKeys = [
    "detectedType",
    "ssccOutput",
    "epcOutput",
    "checkDigitOutput",
    "companyPrefixOutput",
    "serialReferenceOutput",
    "filterOutput",
    "partitionOutput",
    "pureUriOutput",
    "tagUriOutput"
  ];

  resultKeys.forEach((key) => {
    elements[key].textContent = "-";
  });
}

function showResult(result, detectedType, warning = "") {
  elements.detectedType.textContent = detectedType;
  elements.ssccOutput.textContent = result.sscc;
  elements.epcOutput.textContent = result.epcHex;
  elements.checkDigitOutput.textContent = result.checkDigit;
  elements.companyPrefixOutput.textContent = result.companyPrefix;
  elements.serialReferenceOutput.textContent = result.serialReference;
  elements.filterOutput.textContent = String(result.filterValue);
  elements.partitionOutput.textContent = String(result.partition);
  elements.pureUriOutput.textContent = result.pureUri;
  elements.tagUriOutput.textContent = result.tagUri;

  if (warning) {
    setStatus(warning, "warning");
  } else {
    setStatus("Conversion completed successfully.", "success");
  }
}

function analyze() {
  resetResults();

  const input = cleanInput(elements.analyzerInput.value);
  const companyPrefixDigits = Number(elements.companyPrefixLength.value);
  const filterValue = Number(elements.filterValue.value);

  if (!input) {
    setStatus("Paste an SSCC-18 or EPC SSCC-96 HEX value first.", "warning");
    return;
  }

  try {
    if (onlyDigits(input) && input.length === 18) {
      const result = encodeSsccToEpc(input, companyPrefixDigits, filterValue);
      showResult(result, "SSCC-18");
      return;
    }

    if (isHex(input) && input.length === 24) {
      const result = decodeEpcToSscc(input);
      const warning = /^0+$/.test(result.reservedBits)
        ? ""
        : "Conversion completed, but the reserved 24 bits are not all zero.";
      showResult(result, "EPC SSCC-96 HEX", warning);
      return;
    }

    setStatus("Input was not recognized. Use either 18 digits for SSCC or 24 hex characters for EPC SSCC-96.", "danger");
  } catch (error) {
    setStatus(error.message, "danger");
  }
}

function clearAll() {
  elements.analyzerInput.value = "";
  resetResults();
  setStatus("Waiting for input.", "neutral");
}

function loadDemo() {
  elements.analyzerInput.value = "123456789012345675";
  elements.companyPrefixLength.value = "7";
  elements.filterValue.value = "0";
  analyze();
}

elements.analyzeBtn.addEventListener("click", analyze);
elements.clearBtn.addEventListener("click", clearAll);
elements.loadDemoBtn.addEventListener("click", loadDemo);

elements.analyzerInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    analyze();
  }
});
