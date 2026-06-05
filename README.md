# EPC / SSCC Converter

A browser-based tool for converting, validating and analyzing EPC, SSCC and RFID-related values.

This project was built as a practical utility for working with logistics identifiers, RFID labels, SSCC-18 numbers and EPC HEX values.

The goal is to make it easier to inspect scanned RFID/barcode data, validate values and convert between commonly used formats.

---

## Features

- Convert SSCC-18 values to EPC SSCC-96 HEX
- Convert EPC SSCC-96 HEX values to SSCC-18
- Validate SSCC check digits
- Analyze pasted input automatically
- Detect whether input looks like SSCC or EPC HEX
- Generate EPC Pure Identity URI
- Generate EPC Tag URI
- Browser-based and lightweight
- No backend required
- Works locally/offline
- No external libraries

---

## Use Cases

- RFID label testing
- SSCC validation
- EPC HEX debugging
- Warehouse process testing
- Barcode and RFID troubleshooting
- Logistics data conversion
- Internal tool prototyping
- Learning EPC / RFID encoding basics

---

## Tech Stack

- HTML
- CSS
- JavaScript
- Browser APIs

---

## Demo Values

```txt
SSCC-18:
123456789012345675

Company Prefix Length:
7

EPC SSCC-96 HEX:
31148F2B3871528987000000
```

> Note: Demo values are generic examples only and should not represent real production data.

---

## Project Structure

```txt
epc-sscc-converter/
│
├── index.html
├── style.css
├── app.js
├── README.md
├── LICENSE
└── .gitignore
```

---

## Running Locally

Clone the repository:

```bash
git clone https://github.com/your-username/epc-sscc-converter.git
```

Open the folder:

```bash
cd epc-sscc-converter
```

Start a simple local web server:

```bash
python -m http.server 8000
```

Open in your browser:

```txt
http://localhost:8000
```

You can also open `index.html` directly in a browser.

---

## How SSCC encoding works

An SSCC-18 consists of:

```txt
Extension digit + GS1 Company Prefix + Serial Reference + Check Digit
```

When encoded as EPC SSCC-96, the check digit is not stored directly in the EPC.  
It is recalculated when decoding back to SSCC-18.

The GS1 Company Prefix length is required when converting SSCC to EPC because it determines the EPC partition value.

---

## Security / Privacy Notes

Before using this tool publicly, make sure to remove:

- Real company data
- Real SSCC/EPC production examples
- Internal URLs or network paths
- Scanner license keys
- API keys or tokens
- Customer or supplier information
- Internal screenshots

This public version does not contain tokens, credentials, scanner licenses or company-specific data.

---

## Roadmap

- Add more EPC scheme support
- Add import/export test cases
- Add copy-to-clipboard buttons for all outputs
- Add dark/light theme toggle
- Add automated test suite
- Add optional barcode scanner support
- Add GS1 Digital Link output

---

## Disclaimer

This project is intended for learning, testing and debugging purposes. Always validate results before using them in production environments.
