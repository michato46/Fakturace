import { useState, useEffect, useRef } from 'react';
import { Save, Building2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { UserProfile } from '../types/database';
import { convertCzechAccountToIBAN, validateCzechAccountNumber, formatIBAN } from '../utils/iban';
import { validateICO, validateDIC, validateZIP } from '../utils/formatters';
import { getNumberingSettings, createDefaultNumberingSettings, formatInvoiceNumber } from '../utils/invoice-numbering';
import type { NumberingSettings } from '../utils/invoice-numbering';
import IcoInputWithAres from '../components/IcoInputWithAres';
import type { AresData } from '../components/IcoInputWithAres';

interface SettingsProps {
  onSuccess: (message: string) => void;
}

export default function Settings({ onSuccess }: SettingsProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [ico, setIco] = useState('');
  const [dic, setDic] = useState('');
  const [address, setAddress] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [iban, setIban] = useState('');
  const [swift, setSwift] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [signaturePreview, setSignaturePreview] = useState<string>('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const [vatPayer, setVatPayer] = useState(false);
  const [vatPeriodType, setVatPeriodType] = useState<'monthly' | 'quarterly'>('quarterly');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [userId, setUserId] = useState<string | null>(null);

  const [numberingPrefix, setNumberingPrefix] = useState('');
  const [numberingYearFormat, setNumberingYearFormat] = useState<'YYYY' | 'YY'>('YYYY');
  const [numberingSeparator, setNumberingSeparator] = useState('-');
  const [numberingNextNumber, setNumberingNextNumber] = useState(1);
  const [numberingResetYearly, setNumberingResetYearly] = useState(true);
  const [numberingSettingsId, setNumberingSettingsId] = useState<string | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setCompanyName(data.company_name || '');
        setIco(data.ico || '');
        setDic(data.dic || '');
        setAddress(data.address || '');
        setStreet(data.street || '');
        setCity(data.city || '');
        setZip(data.zip || '');
        setBankAccount(data.bank_account || '');
        setIban(data.iban || '');
        setSwift(data.swift || '');
        setEmail(data.email || '');
        setPhone(data.phone || '');
        setWebsite(data.website || '');
        setLogoUrl(data.logo_url || '');
        setSignatureUrl(data.signature_url || '');
        setVatPayer(data.vat_payer || false);
        setVatPeriodType(data.vat_period_type || 'quarterly');

        if (data.logo_url) {
          const { data: { publicUrl } } = supabase.storage
            .from('company-files')
            .getPublicUrl(data.logo_url);
          setLogoPreview(publicUrl);
        }

        if (data.signature_url) {
          const { data: { publicUrl } } = supabase.storage
            .from('company-files')
            .getPublicUrl(data.signature_url);
          setSignaturePreview(publicUrl);
        }
      }

      const numberingSettings = await getNumberingSettings(user.id);
      if (numberingSettings) {
        setNumberingSettingsId(numberingSettings.id);
        setNumberingPrefix(numberingSettings.prefix);
        setNumberingYearFormat(numberingSettings.year_format);
        setNumberingSeparator(numberingSettings.separator);
        setNumberingNextNumber(numberingSettings.next_number);
        setNumberingResetYearly(numberingSettings.reset_yearly);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAresData = (data: AresData) => {
    setCompanyName(data.name);
    setIco(data.ico);
    if (data.dic) setDic(data.dic);
    setStreet(data.street);
    setCity(data.city);
    setZip(data.zip);
    onSuccess('Údaje načteny z ARES');
  };

  const handleBankAccountChange = (value: string) => {
    setBankAccount(value);

    if (value && validateCzechAccountNumber(value)) {
      try {
        const calculatedIban = convertCzechAccountToIBAN(value);
        setIban(calculatedIban);
        setErrors({ ...errors, bankAccount: '', iban: '' });
      } catch (error) {
        setErrors({ ...errors, bankAccount: 'Nepodařilo se vypočítat IBAN' });
      }
    } else if (value) {
      setErrors({ ...errors, bankAccount: 'Neplatný formát čísla účtu (např. 123456789/0100)' });
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 524288) {
      setErrors({ ...errors, logo: 'Soubor je příliš velký (max 500KB)' });
      return;
    }

    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setErrors({ ...errors, logo: 'Pouze JPG a PNG formáty jsou povoleny' });
      return;
    }

    setLogoFile(file);
    setErrors({ ...errors, logo: '' });

    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSignatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 524288) {
      setErrors({ ...errors, signature: 'Soubor je příliš velký (max 500KB)' });
      return;
    }

    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setErrors({ ...errors, signature: 'Pouze JPG a PNG formáty jsou povoleny' });
      return;
    }

    setSignatureFile(file);
    setErrors({ ...errors, signature: '' });

    const reader = new FileReader();
    reader.onloadend = () => {
      setSignaturePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setLogoUrl('');
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  const removeSignature = () => {
    setSignatureFile(null);
    setSignaturePreview('');
    setSignatureUrl('');
    if (signatureInputRef.current) {
      signatureInputRef.current.value = '';
    }
  };

  const uploadFile = async (file: File, type: 'logo' | 'signature'): Promise<string | null> => {
    if (!userId) return null;

    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${userId}/${type}.${fileExt}`;

      const { data: existingFiles } = await supabase.storage
        .from('company-files')
        .list(userId);

      if (existingFiles) {
        const existingFile = existingFiles.find((f) => f.name.startsWith(type));
        if (existingFile) {
          await supabase.storage
            .from('company-files')
            .remove([`${userId}/${existingFile.name}`]);
        }
      }

      const { error: uploadError } = await supabase.storage
        .from('company-files')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      return filePath;
    } catch (error) {
      console.error(`Error uploading ${type}:`, error);
      return null;
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (ico && !validateICO(ico)) {
      newErrors.ico = 'IČO musí obsahovat 8 číslic';
    }

    if (dic && !validateDIC(dic)) {
      newErrors.dic = 'DIČ musí být ve formátu CZ + 8-10 číslic';
    }

    if (vatPayer && !dic) {
      newErrors.dic = 'DIČ je povinné pro plátce DPH';
    }

    if (zip && !validateZIP(zip)) {
      newErrors.zip = 'PSČ musí obsahovat 5 číslic';
    }

    if (bankAccount && !validateCzechAccountNumber(bankAccount)) {
      newErrors.bankAccount = 'Neplatný formát čísla účtu';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !userId) {
      return;
    }

    setSaving(true);

    try {
      let newLogoUrl = logoUrl;
      let newSignatureUrl = signatureUrl;

      if (logoFile) {
        setUploadingLogo(true);
        const uploadedPath = await uploadFile(logoFile, 'logo');
        if (uploadedPath) {
          newLogoUrl = uploadedPath;
        }
        setUploadingLogo(false);
      }

      if (signatureFile) {
        setUploadingSignature(true);
        const uploadedPath = await uploadFile(signatureFile, 'signature');
        if (uploadedPath) {
          newSignatureUrl = uploadedPath;
        }
        setUploadingSignature(false);
      }

      const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      const profileData = {
        id: userId,
        company_name: companyName || null,
        ico: ico || null,
        dic: dic || null,
        address: address || null,
        street: street || null,
        city: city || null,
        zip: zip || null,
        bank_account: bankAccount || null,
        iban: iban || null,
        swift: swift || null,
        email: email || null,
        phone: phone || null,
        website: website || null,
        logo_url: newLogoUrl || null,
        signature_url: newSignatureUrl || null,
        vat_payer: vatPayer,
        vat_period_type: vatPeriodType,
      };

      if (existingProfile) {
        const { error } = await supabase
          .from('user_profiles')
          .update({
            company_name: profileData.company_name,
            ico: profileData.ico,
            dic: profileData.dic,
            address: profileData.address,
            street: profileData.street,
            city: profileData.city,
            zip: profileData.zip,
            bank_account: profileData.bank_account,
            iban: profileData.iban,
            swift: profileData.swift,
            email: profileData.email,
            phone: profileData.phone,
            website: profileData.website,
            logo_url: profileData.logo_url,
            signature_url: profileData.signature_url,
            vat_payer: profileData.vat_payer,
            vat_period_type: profileData.vat_period_type,
          })
          .eq('id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_profiles')
          .insert(profileData);

        if (error) throw error;
      }

      if (numberingSettingsId) {
        const { error: numberingError } = await supabase
          .from('numbering_settings')
          .update({
            prefix: numberingPrefix,
            year_format: numberingYearFormat,
            separator: numberingSeparator,
            next_number: numberingNextNumber,
            reset_yearly: numberingResetYearly,
          })
          .eq('id', numberingSettingsId);

        if (numberingError) throw numberingError;
      } else if (userId) {
        const { data: newSettings, error: numberingError } = await supabase
          .from('numbering_settings')
          .insert({
            user_id: userId,
            prefix: numberingPrefix,
            year_format: numberingYearFormat,
            separator: numberingSeparator,
            next_number: numberingNextNumber,
            reset_yearly: numberingResetYearly,
          })
          .select()
          .single();

        if (numberingError) throw numberingError;
        if (newSettings) {
          setNumberingSettingsId(newSettings.id);
        }
      }

      onSuccess('Profil byl úspěšně uložen');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Chyba při ukládání profilu');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám profil...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center gap-3 mb-8">
          <Building2 className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Nastavení profilu</h1>
        </div>

        <div className="space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Údaje firmy</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Název firmy
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Moje firma s.r.o."
                />
              </div>

              <IcoInputWithAres
                value={ico}
                onChange={setIco}
                onAresData={handleAresData}
                label="IČO"
                error={errors.ico}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DIČ
                </label>
                <input
                  type="text"
                  value={dic}
                  onChange={(e) => setDic(e.target.value)}
                  placeholder="CZ12345678"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.dic ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.dic && (
                  <p className="mt-1 text-sm text-red-600">{errors.dic}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ulice a č.p.
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Hlavní 123"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Město
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Praha"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  PSČ
                </label>
                <input
                  type="text"
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  placeholder="110 00"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.zip ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.zip && (
                  <p className="mt-1 text-sm text-red-600">{errors.zip}</p>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Bankovní údaje</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Číslo účtu
                </label>
                <input
                  type="text"
                  value={bankAccount}
                  onChange={(e) => handleBankAccountChange(e.target.value)}
                  placeholder="123456789/0100"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.bankAccount ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.bankAccount && (
                  <p className="mt-1 text-sm text-red-600">{errors.bankAccount}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Formát: číslo-účtu/kód-banky nebo číslo/kód-banky
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  IBAN
                </label>
                <input
                  type="text"
                  value={iban ? formatIBAN(iban) : ''}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600"
                  placeholder="Automaticky vypočítáno"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Automaticky vypočítáno z čísla účtu
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SWIFT/BIC
                </label>
                <input
                  type="text"
                  value={swift}
                  onChange={(e) => setSwift(e.target.value.toUpperCase())}
                  placeholder="FIOBCZPPXXX"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  SWIFT/BIC kód banky pro mezinárodní platby
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Kontaktní údaje</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="firma@email.cz"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+420 123 456 789"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webová stránka
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://www.firma.cz"
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Logo a podpis</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Logo firmy
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {logoPreview ? (
                    <div className="relative">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="max-h-32 mx-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={removeLogo}
                        className="absolute top-0 right-0 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        Nahrát logo
                      </button>
                    </div>
                  )}
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </div>
                {errors.logo && (
                  <p className="mt-1 text-sm text-red-600">{errors.logo}</p>
                )}
                <p className="mt-2 text-xs text-gray-500">
                  JPG nebo PNG, max 500KB. Zobrazí se v hlavičce PDF faktury.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Podpis (volitelné)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {signaturePreview ? (
                    <div className="relative">
                      <img
                        src={signaturePreview}
                        alt="Signature preview"
                        className="max-h-32 mx-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={removeSignature}
                        className="absolute top-0 right-0 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <button
                        type="button"
                        onClick={() => signatureInputRef.current?.click()}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        Nahrát podpis
                      </button>
                    </div>
                  )}
                  <input
                    ref={signatureInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png"
                    onChange={handleSignatureChange}
                    className="hidden"
                  />
                </div>
                {errors.signature && (
                  <p className="mt-1 text-sm text-red-600">{errors.signature}</p>
                )}
                <p className="mt-2 text-xs text-gray-500">
                  JPG nebo PNG, max 500KB. Zobrazí se v patičce PDF faktury.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Nastavení DPH</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="vatPayer"
                  checked={vatPayer}
                  onChange={(e) => setVatPayer(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="vatPayer" className="text-sm font-medium text-gray-700">
                  Jsem plátce DPH
                </label>
              </div>

              {vatPayer && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Typ plátce
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        value="monthly"
                        checked={vatPeriodType === 'monthly'}
                        onChange={(e) => setVatPeriodType(e.target.value as 'monthly' | 'quarterly')}
                        className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Měsíční</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        value="quarterly"
                        checked={vatPeriodType === 'quarterly'}
                        onChange={(e) => setVatPeriodType(e.target.value as 'monthly' | 'quarterly')}
                        className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Kvartální</span>
                    </label>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Nastavení typu plátce ovlivní zobrazení období v přiznání k DPH
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Číslování faktur</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prefix
                  </label>
                  <input
                    type="text"
                    value={numberingPrefix}
                    onChange={(e) => setNumberingPrefix(e.target.value)}
                    placeholder="FV, FAK..."
                    maxLength={10}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Volitelný prefix čísla faktury
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Formát roku
                  </label>
                  <select
                    value={numberingYearFormat}
                    onChange={(e) => setNumberingYearFormat(e.target.value as 'YYYY' | 'YY')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="YYYY">2025 (celý rok)</option>
                    <option value="YY">25 (zkrácený)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Oddělovač
                  </label>
                  <select
                    value={numberingSeparator}
                    onChange={(e) => setNumberingSeparator(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="-">Pomlčka (-)</option>
                    <option value="/">Lomítko (/)</option>
                    <option value="">Žádný</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Další číslo
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={numberingNextNumber}
                    onChange={(e) => setNumberingNextNumber(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Číslo, které bude použito pro další fakturu
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Náhled čísla faktury
                  </label>
                  <div className="w-full px-3 py-2 border border-gray-200 rounded-md bg-blue-50 text-blue-900 font-mono text-lg">
                    {formatInvoiceNumber(
                      {
                        id: '',
                        user_id: '',
                        prefix: numberingPrefix,
                        year_format: numberingYearFormat,
                        separator: numberingSeparator,
                        next_number: numberingNextNumber,
                        reset_yearly: numberingResetYearly,
                        last_reset_year: new Date().getFullYear(),
                      },
                      numberingNextNumber
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="resetYearly"
                  checked={numberingResetYearly}
                  onChange={(e) => setNumberingResetYearly(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="resetYearly" className="text-sm font-medium text-gray-700">
                  Resetovat číslování každý rok
                </label>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <p className="text-sm text-blue-900">
                  <strong>Příklady formátů:</strong>
                </p>
                <ul className="mt-2 text-sm text-blue-800 space-y-1">
                  <li>FV-2025-001 (prefix, rok, číslo s pomlčkou)</li>
                  <li>2025/001 (rok, číslo s lomítkem)</li>
                  <li>FAK2025001 (bez oddělovače)</li>
                  <li>25-001 (zkrácený rok)</li>
                </ul>
              </div>
            </div>
          </section>

          <div className="flex justify-end pt-6 border-t">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Ukládám...' : 'Uložit'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
