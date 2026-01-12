export function convertCzechAccountToIBAN(accountNumber: string): string {
  const parts = accountNumber.split('/');
  if (parts.length !== 2) {
    throw new Error('Neplatný formát čísla účtu. Použijte formát: číslo-účtu/kód-banky nebo číslo-účtu/kód-banky');
  }

  const [account, bankCode] = parts;
  const accountParts = account.split('-');

  let prefix = '';
  let accountNum = account;

  if (accountParts.length === 2) {
    prefix = accountParts[0].padStart(6, '0');
    accountNum = accountParts[1];
  } else {
    prefix = '000000';
  }

  const paddedAccount = accountNum.padStart(10, '0');
  const bban = bankCode.padStart(4, '0') + prefix + paddedAccount;

  const checkDigits = calculateIBANCheckDigits('CZ', bban);

  return `CZ${checkDigits}${bban}`;
}

function calculateIBANCheckDigits(countryCode: string, bban: string): string {
  const rearranged = bban + countryCode + '00';

  const numericString = rearranged
    .split('')
    .map(char => {
      if (char >= 'A' && char <= 'Z') {
        return (char.charCodeAt(0) - 'A'.charCodeAt(0) + 10).toString();
      }
      return char;
    })
    .join('');

  const remainder = mod97(numericString);
  const checkDigits = 98 - remainder;

  return checkDigits.toString().padStart(2, '0');
}

function mod97(numericString: string): number {
  let remainder = 0;

  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + parseInt(numericString[i])) % 97;
  }

  return remainder;
}

export function validateCzechAccountNumber(accountNumber: string): boolean {
  const regex = /^(\d{1,6}-)?(\d{1,10})\/(\d{4})$/;
  return regex.test(accountNumber);
}

export function formatIBAN(iban: string): string {
  return iban.replace(/(.{4})/g, '$1 ').trim();
}
