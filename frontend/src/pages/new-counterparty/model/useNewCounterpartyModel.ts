import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { counterpartiesApi, productsApi } from '@/entities/api/client';
import type { CounterpartyType, CreateCounterpartyInput, ContactPersonInput, CreateBranchInput } from '@/entities/types';
import { type FieldError, type BranchFormData, type LinkedProduct } from './types';
import { usePhoneMask, isPhoneValid, isPhoneComplete } from '../lib/phone';
import { emptyContactPerson, emptyBranch } from '../lib/helpers';
import { validateInn, validateKpp, validateOkpo, isEmailValid, findDuplicateEmails,
  parseBackendErrors } from '../lib/validation';

export function useNewCounterpartyModel() {
  const navigate = useNavigate();

  const [isLoading, setIsLoading] =
    useState(false);

  const [generalError, setGeneralError] =
    useState<string | null>(null);

  const [fieldErrors, setFieldErrors] =
    useState<FieldError[]>([]);

  const [formData, setFormData] =
    useState<CreateCounterpartyInput>({
      counterparty_type:
        'Юридическое лицо',
      name: '',
      legal_name: '',
      inn: '',
      kpp: '',
      okpo: '',
      phone: '',
      email: '',
      address: '',
    });

  const companyPhone =
    usePhoneMask(formData.phone);

  /* additional */

  const [includeContacts, setIncludeContacts] =
    useState(false);

  const [contactPersons, setContactPersons] =
    useState<ContactPersonInput[]>([]);

  const [includeBranches, setIncludeBranches] =
    useState(false);

  const [branches, setBranches] =
    useState<BranchFormData[]>([]);

  const [includeProducts, setIncludeProducts] =
    useState(false);

  /* products */

  const [linkedProducts, setLinkedProducts] =
    useState<LinkedProduct[]>([]);

  const [allProducts, setAllProducts] =
    useState<any[]>([]);

  const [loadingProducts, setLoadingProducts] =
    useState(false);

  const [productFilter, setProductFilter] =
    useState('');

  const [productEnv, setProductEnv] =
    useState('production');

  const [
    productIsPrimary,
    setProductIsPrimary,
  ] = useState(false);

  useEffect(() => {
    if (
      !includeProducts ||
      allProducts.length > 0
    ) {
      return;
    }

    setLoadingProducts(true);

    collectPages((page, size) => productsApi.getProducts({
        page, size,
      }))
      .then((response) =>
        setAllProducts(
          response.items ?? [],
        ),
      )
      .catch(() => { })
      .finally(() =>
        setLoadingProducts(false),
      );
  }, [
    includeProducts,
    allProducts.length,
  ]);

  const clearErrors = () => {
    setGeneralError(null);
    setFieldErrors([]);
  };

  /* ──────────────────────────────────────
     TYPE
  ────────────────────────────────────── */

  const handleTypeChange = (
    type: CounterpartyType,
  ) => {
    clearErrors();

    setFormData((prev) => ({
      ...prev,
      counterparty_type: type,
      inn: '',
      kpp:
        type === 'Юридическое лицо'
          ? prev.kpp
          : '',
    }));

    if (type !== 'Юридическое лицо') {
      setIncludeBranches(false);
      setBranches([]);
    }
  };

  /* ──────────────────────────────────────
     CONTACTS
  ────────────────────────────────────── */

  const toggleContacts = () => {
    if (includeContacts) {
      setIncludeContacts(false);
      setContactPersons([]);
      return;
    }

    setIncludeContacts(true);

    if (!contactPersons.length) {
      setContactPersons([
        emptyContactPerson(),
      ]);
    }
  };

  const updateContact = (
    index: number,
    value: ContactPersonInput,
  ) => {
    setContactPersons((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index
          ? value
          : item,
      ),
    );
  };

  /* ──────────────────────────────────────
     BRANCHES
  ────────────────────────────────────── */

  const toggleBranches = () => {
    if (includeBranches) {
      setIncludeBranches(false);
      setBranches([]);
      return;
    }

    setIncludeBranches(true);

    if (!branches.length) {
      setBranches([emptyBranch()]);
    }
  };

  const updateBranch = (
    index: number,
    value: BranchFormData,
  ) => {
    setBranches((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index
          ? value
          : item,
      ),
    );
  };

  /* ──────────────────────────────────────
     PRODUCTS
  ────────────────────────────────────── */

  const filteredProducts =
    allProducts.filter((product) => {
      if (
        linkedProducts.some(
          (linked) =>
            linked.product.id ===
            product.id,
        )
      ) {
        return false;
      }

      const query =
        productFilter
          .trim()
          .toLowerCase();

      if (!query) return true;

      return (
        (
          product.display_name ||
          product.name ||
          ''
        )
          .toLowerCase()
          .includes(query) ||
        (product.vendor || '')
          .toLowerCase()
          .includes(query)
      );
    });

  /* ──────────────────────────────────────
     VALIDATION
  ────────────────────────────────────── */

  const innLength =
    formData.counterparty_type ===
      'Юридическое лицо'
      ? 10
      : 12;

  const innValidation = validateInn(
    formData.inn,
    formData.counterparty_type,
  );

  const kppValidation = validateKpp(
    formData.kpp ?? '',
  );

  const okpoValidation = validateOkpo(
    formData.okpo ?? '',
  );

  const isMainValid =
    !!formData.name.trim() &&
    !!formData.legal_name.trim() &&
    innValidation.valid &&
    (
      formData.counterparty_type !==
      'Юридическое лицо' ||
      kppValidation.valid
    ) &&
    okpoValidation.valid;

  const areContactsValid =
    !includeContacts ||
    contactPersons.every(
      (contact) =>
        // хотя бы одно из ФИО заполнено
        (!!contact.last_name?.trim() ||
         !!contact.first_name?.trim() ||
         !!contact.middle_name?.trim()) &&
        // телефон либо пустой, либо полный
        isPhoneValid(contact.phone ?? '') &&
        // email либо пустой, либо валидный
        isEmailValid(contact.email ?? ''),
    );

  const areBranchesValid =
    !includeBranches ||
    branches.every(
      (branch) =>
        !!branch.name.trim() &&
        !!branch.legal_name.trim() &&
        validateKpp(branch.kpp).valid &&
        validateOkpo(branch.okpo).valid &&
        isPhoneComplete(branch.phone) &&
        !!branch.email.trim() &&
        isEmailValid(branch.email),
    );

  const duplicates = findDuplicateEmails(
    formData.email,
    contactPersons,
    includeContacts,
    branches,
    includeBranches,
  );

  const companyContactsValid =
    (companyPhone.isEmpty || companyPhone.isComplete) &&
    isEmailValid(formData.email);

  const isFormValid =
    isMainValid &&
    companyContactsValid &&
    areContactsValid &&
    areBranchesValid &&
    duplicates.length === 0;

  /* ──────────────────────────────────────
     SUBMIT
  ────────────────────────────────────── */

  const handleSubmit = async () => {
    clearErrors();

    if (!isFormValid) {
      setGeneralError(
        'Проверьте обязательные поля перед созданием контрагента.',
      );

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });

      return;
    }

    setIsLoading(true);

    let createdId: string | null = null;

    try {
      const payload: any = {
        counterparty_type:
          formData.counterparty_type,
        name: formData.name.trim(),
        legal_name:
          formData.legal_name.trim(),
        inn: formData.inn,
        phone: companyPhone.rawValue,
      };

      if (formData.email.trim()) {
        payload.email =
          formData.email.trim();
      }

        if (formData.counterparty_type === 'Юридическое лицо') {
        payload.kpp = formData.kpp;
      }

      if (formData.okpo) {
        payload.okpo = formData.okpo;
      }

      if (formData.address?.trim()) {
        payload.address =
          formData.address.trim();
      }

      if (
        includeContacts &&
        contactPersons.length
      ) {
        payload.contact_persons =
          contactPersons.map(
            (contact) => {
               const result: any = {
                first_name: contact.first_name.trim() || undefined,
                last_name: contact.last_name.trim() || undefined,
              };

              if (
                contact.middle_name?.trim()
              ) {
                result.middle_name =
                  contact.middle_name.trim();
              }

              if (contact.phone) {
                result.phone =
                  contact.phone;
              }

              if (
                contact.extension?.trim()
              ) {
                result.extension =
                  contact.extension.trim();
              }

              if (
                contact.position?.trim()
              ) {
                result.position =
                  contact.position.trim();
              }

              if (contact.email?.trim()) {
                result.email =
                  contact.email.trim();
              }

              const messengers: any = {};

              if (
                contact.messengers
                  ?.telegram
              ) {
                messengers.telegram =
                  contact.messengers.telegram;
              }

              if (
                contact.messengers?.vk
              ) {
                messengers.vk =
                  contact.messengers.vk;
              }

              if (
                Object.keys(messengers)
                  .length
              ) {
                result.messengers =
                  messengers;
              }

              return result;
            },
          );
      }

      const created =
        await counterpartiesApi.create(
          payload,
        );

      createdId = created.id;

      if (
        includeBranches &&
        branches.length
      ) {
        for (const branch of branches) {
          const data: CreateBranchInput = {
            name: branch.name.trim(),
            legal_name:
              branch.legal_name.trim(),
            kpp: branch.kpp,
            phone: branch.phone,
            email: branch.email.trim(),
          };

          if (branch.okpo) {
            data.okpo = branch.okpo;
          }

          if (branch.address.trim()) {
            data.address =
              branch.address.trim();
          }

          await counterpartiesApi.createBranch(
            created.id,
            data,
          );
        }
      }

      for (const linked of linkedProducts) {
        await counterpartiesApi.linkProduct(
          created.id,
          {
            product_id:
              linked.product.id,
            environment:
              linked.environment,
            is_primary:
              linked.is_primary,
          },
        );
      }

      navigate(
        `/counterparties/${created.id}`,
      );
    } catch (error: any) {
      if (createdId) {
        try {
          await counterpartiesApi.delete(
            createdId,
          );
        } catch {
          console.error(
            'Не удалось откатить создание контрагента',
          );
        }
      }

      const parsed =
        parseBackendErrors(error);

      setGeneralError(parsed.general);
      setFieldErrors(parsed.fields);

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    navigate, generalError, fieldErrors, formData, handleTypeChange, clearErrors,
    setFormData, innLength, innValidation, kppValidation, okpoValidation, companyPhone,
    toggleContacts, contactPersons, includeContacts, setContactPersons, updateContact,
    toggleBranches, branches, includeBranches, setBranches, updateBranch,
    setIncludeProducts, linkedProducts, includeProducts, productFilter,
    setProductFilter, setProductEnv, productEnv, productIsPrimary, setProductIsPrimary,
    loadingProducts, filteredProducts, setLinkedProducts, isMainValid,
    companyContactsValid, duplicates, handleSubmit, isLoading, isFormValid,
  };
}
