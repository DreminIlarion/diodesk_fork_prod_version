import { displayText, singleLine } from '@/shared/lib/displayText';
import { useQuery, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, Save } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { productsApi } from '@/entities/api/client';
import { DynamicAttributesFields } from '@/features/product-attributes/DynamicAttributesFields';
import { useToast } from '@/shared/ui/use-toast';
import { ActionButton } from '@/shared/ui/ActionButton';
import { type ProductForm, type ProductCategory } from './model/types';
import { EMPTY_FORM, INPUT_CLASS, PRODUCT_CATEGORIES, PRODUCT_STATUSES, ATTRIBUTE_LABELS } from './model/config';
import { getInitialAttributes, isAttributeFilled, cleanAttributes } from './lib/helpers';
import { ProductIdentity } from '@/entities/product/ProductIdentity';
import type { Product } from '@/entities/product/ProductCard';
import { catMeta, statusMeta } from '@/entities/product/presentation';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shared/ui/select';
import './create-product.css';

/* ═══════════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════════ */
export default function CreateProductPage() {
  const {productId}=useParams();
  const product=useQuery({
    queryKey:['products','detail',productId],enabled:!!productId,staleTime:0,
    queryFn:({signal})=>productsApi.getProduct(productId!,signal),
  });
  const category=product.data?.category;
  const schema=useQuery({
    queryKey:['products','schema',category],enabled:!!category,
    queryFn:()=>productsApi.getCategorySchema(category!),staleTime:180000,
  });
  if(!productId)return <ProductEditor key="new"/>;
  if(product.isError||schema.isError)return <button onClick={()=>void (product.isError?product:schema).refetch()}>Не удалось загрузить продукт. Повторить</button>;
  if(!product.data||(product.isFetching&&!product.isFetchedAfterMount)||!schema.data)return <p role="status">Загружаем продукт…</p>;
  return <ProductEditor key={productId} product={product.data} initialSchema={schema.data}/>;
}

function ProductEditor({product,initialSchema}:{product?:Product;initialSchema?:unknown}) {
  const navigate = useNavigate();
  const { toast } = useToast();

  const client = useQueryClient();
  const location = useLocation();
  const account = useAuthStore(state => state.user?.id || state.user?.user_id);
  const draftKey = ['products', 'failed-draft', account];
  const sameAccount = () => {
    const user = useAuthStore.getState().user;
    return !!user && account === (user.id || user.user_id);
  };
  const draft = location.state?.restoreProduct
    ? client.getQueryData<{ form: ProductForm; schema: unknown }>(draftKey) : undefined;
  const [form, setForm] = useState<ProductForm>(() => product?{
    name:product.name,vendor:product.vendor,version:product.version??'',description:product.description??'',
    status:product.status as ProductForm['status'],category:product.category as ProductCategory,
    attributes:{...product.attributes},
  }:draft?.form ?? { ...EMPTY_FORM });
  const [registration,setRegistration]=useState(product?.registration_number??'');
  function back(){
    if(product&&location.state?.fromCatalog)navigate(-1);
    else navigate('/products',{replace:!!product});
  }
  const edit=useMutation({
    mutationFn:(payload:Parameters<typeof productsApi.updateProduct>[1])=>productsApi.updateProduct(product!.id,payload),
    onSuccess:async updated=>{
      if(!sameAccount())return;
      client.setQueryData(['products','detail',updated.id],updated);
      client.setQueriesData<{items:Product[]}>({queryKey:['products','list']},prev=>
        prev?.items?{...prev,items:prev.items.map(item=>item.id===updated.id?updated:item)}:prev);
      await Promise.all([client.invalidateQueries({queryKey:['products','list']}),
        client.invalidateQueries({queryKey:['counterparties','detail'],predicate:q=>q.queryKey[3]==='products'})]);
      toast({variant:'success',title:'Изменения сохранены'});
      back();
    },
    onError:(err:any)=>toast({title:'Изменения не сохранены',variant:'destructive',
      description:err?.response?.status===409?'Регистрационный номер уже занят.':'Проверьте название и характеристики продукта.'}),
  });

  const [schema, setSchema] = useState<any | null>(initialSchema ?? draft?.schema ?? null);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaError, setSchemaError] = useState(false);
  const creating = useIsMutating({ mutationKey: ['products', 'create'] }) > 0 || edit.isPending;
  const create = useMutation({
    mutationKey: ['products', 'create'],
    mutationFn: productsApi.createProduct,
    onSuccess: () => {
      if (!sameAccount()) return;
      if (location.state?.restoreProduct) client.setQueryData(draftKey, null);
      void client.invalidateQueries({ queryKey: ['products', 'list'] });
      toast({ variant: 'success', title: 'Продукт создан' });
    },
    onError: (error: any) => {
      if (!sameAccount()) return;
      client.setQueryData(draftKey, { form, schema });
      const message = error?.response?.data?.error?.public_message ??
        error?.response?.data?.error?.message ?? error?.response?.data?.detail;
      toast({
        title: 'Ошибка создания', variant: 'destructive',
        description: typeof message === 'string' ? message : 'Проверьте заполненные данные',
      });
    },
  });

  // Защита от устаревших ответов API
  const drafts = useRef<Record<string, ProductForm["attributes"]>>({});
  const categoryRequestRef = useRef(0);

  /* ═══════════════════════════════════════════════════════════════
     UPDATE FORM
     ═══════════════════════════════════════════════════════════════ */

  const updateForm = <K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K],
  ) => {
    setForm(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateAttribute = (
    key: string,
    value: any,
  ) => {
    setForm(prev => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [key]: value,
      },
    }));
  };

  /* ═══════════════════════════════════════════════════════════════
     CATEGORY
     ═══════════════════════════════════════════════════════════════ */

  const handleCategoryChange = useCallback(
    async (category: ProductCategory) => {
      const requestId = ++categoryRequestRef.current;

      setForm(prev => ({
        ...prev,
        category,
        attributes: {},
      }));

      setSchema(null);
      setSchemaError(false);
      setSchemaLoading(true);

      try {
        const response =
          await client.fetchQuery({
            queryKey: ['products', 'schema', category],
            queryFn: () => productsApi.getCategorySchema(category), staleTime: 180_000,
          });

        // Игнорируем ответ предыдущего запроса
        if (requestId !== categoryRequestRef.current) {
          return;
        }

        setSchema(response);

        setForm(prev => {
          // Дополнительная защита от смены категории
          if (prev.category !== category) {
            return prev;
          }

          return {
            ...prev,
            attributes: { ...getInitialAttributes(response), ...drafts.current[category] },
          };
        });
      } catch (error) {
        if (requestId !== categoryRequestRef.current) {
          return;
        }

        setSchemaError(true);

        toast({
          title: 'Ошибка',
          description: 'Не удалось загрузить атрибуты категории',
          variant: 'destructive',
        });
      } finally {
        if (requestId === categoryRequestRef.current) {
          setSchemaLoading(false);
        }
      }
    },
    [client, toast],
  );

  /* ═══════════════════════════════════════════════════════════════
     VALIDATION
     ═══════════════════════════════════════════════════════════════ */

  const requiredAttributes: string[] =
    schema?.schema?.required || [];

  const totalRequiredAttributes = requiredAttributes.length;

  const filledRequiredAttributes = requiredAttributes.filter(
    key => isAttributeFilled(form.attributes[key])
  ).length;

  const basicValid =
    form.name.trim().length > 0 &&
    form.vendor.trim().length > 0 &&
    form.category !== '';

  const attributesValid =
    form.category !== '' &&
    !schemaLoading &&
    !schemaError &&
    schema !== null &&
    filledRequiredAttributes === totalRequiredAttributes;

  const formValid = basicValid && attributesValid;

  const invalidUsers = form.attributes.max_concurrent_users != null &&
    (!Number.isSafeInteger(form.attributes.max_concurrent_users) || form.attributes.max_concurrent_users < 0);
  const canCreate = formValid && !creating && !invalidUsers;

  /* ═══════════════════════════════════════════════════════════════
     CREATE
     ═══════════════════════════════════════════════════════════════ */

  const handleCreate = () => {
    if (!canCreate) return;
    const payload={
      name: form.name.trim(),
      vendor: form.vendor.trim(),
      category: form.category,
      description: form.description.trim() || undefined,
      version: form.version.trim() || undefined,
      status: form.status,
      attributes: cleanAttributes(form.attributes, requiredAttributes),
    };
    if(product){
      edit.mutate({...payload,registration_number:registration.trim()||null,
        description:payload.description??null,version:payload.version??null});
      return;
    }
    create.mutate(payload);
    navigate('/products', { replace: true });
  };

  /* ═══════════════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════════════ */

  const missing = [
    !form.name.trim() && 'Название',
    !form.vendor.trim() && 'Вендор',
    !form.category && 'Категория',
    ...requiredAttributes.filter(key => !isAttributeFilled(form.attributes[key]))
      .map(key => ATTRIBUTE_LABELS[key] || schema.schema.properties[key]?.title || key),
  ].filter(Boolean);

  return (
    <div className="desk-section product-editor">
      <header className="section-heading">
        <div className="section-heading-title">
          <button data-control aria-label="К продуктам" onClick={back} disabled={creating}>
            <ArrowLeft size={19}/>
          </button>
          <h1>{product?'Редактирование продукта':'Новый продукт'}</h1>
        </div>
      </header>
      <div className="product-layout">
        <div className="product-fields">
          <section className="desk-surface">
            <h2>Основная информация</h2>
            <div className="product-basics product-title-fields">
              <label>Название <em>*</em>
                <textarea rows={2} required className={INPUT_CLASS} value={form.name} placeholder="Например, Бухгалтерия"
                  onChange={e => updateForm('name', singleLine(e.target.value))}/>
              </label>
              <label>Вендор <em>*</em>
                <input required className={INPUT_CLASS} value={form.vendor} placeholder="Название компании"
                  onChange={e => updateForm('vendor', singleLine(e.target.value))}/>
              </label>
              <div>
                <label htmlFor="product-category">Категория <em>*</em></label>
                <Select required value={form.category} onValueChange={value => {
                  if (!value || value === form.category) return;
                  if (form.category && schema) drafts.current[form.category] = form.attributes;
                  handleCategoryChange(value as ProductCategory);
                }}>
                  <SelectTrigger id="product-category" aria-label="Категория"><SelectValue placeholder="Выберите категорию"/></SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map(({ value, label, icon: Icon }) => (
                      <SelectItem key={value} value={value}>
                        <span className="flex items-center gap-2"><Icon size={17} className={catMeta(value)?.color}/>{label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <label>Версия
                <input className={INPUT_CLASS} value={form.version} placeholder="1.0.0"
                  onChange={e => updateForm('version', singleLine(e.target.value))}/>
              </label>
              {product&&<label>Регистрационный номер
                <input className={INPUT_CLASS} value={registration} onChange={e=>setRegistration(e.target.value)}/>
              </label>}
            </div>
              {product&&form.category!==product.category&&<p role="status">При сохранении характеристики прежней категории будут заменены.</p>}
              <fieldset>
                <legend>Статус</legend>
                <div className="product-choices">
                  {PRODUCT_STATUSES.filter(s=>product||s.value!=='deprecated').map(({ value, label }) => (
                    <button type="button" key={value} aria-pressed={form.status === value}
                      onClick={() => updateForm('status', value)}>
                      <span className={statusMeta(value)?.color}>●</span>{label}
                    </button>
                  ))}
                </div>
              </fieldset>
            <label>Описание
              <textarea rows={3} className={INPUT_CLASS} value={form.description}
                placeholder="Для чего нужен продукт и как его используют"
                onChange={e => updateForm('description', displayText(e.target.value))}/>
            </label>
          </section>
          <section id="product-specification" className="desk-surface product-attributes">
            <h2>Характеристики</h2>
            {!form.category ? <p>Выберите категорию продукта, чтобы увидеть её характеристики.</p> : schemaLoading ? <p role="status">Загружаем характеристики…</p> : schemaError ? (
              <div role="alert">Не удалось загрузить характеристики.{' '}
                <button data-control onClick={() => form.category && handleCategoryChange(form.category)}>Повторить</button>
              </div>
            ) : Object.keys(schema?.schema?.properties ?? {}).length ? (
              <DynamicAttributesFields category={form.category} key={form.category} schemaResponse={schema} values={form.attributes}
                onChange={updateAttribute} labels={ATTRIBUTE_LABELS}/>
            ) : <p>Для этой категории нет дополнительных полей.</p>}
          </section>
        </div>
        <aside className="product-side">
          <div className="product-preview">
          <h2>В каталоге</h2>
          <div className="pc-record editor-sample" data-category={form.category}>
            <ProductIdentity product={{...form,id:product?.id ?? '',display_name:'Название продукта'}}/>
            {form.description && <p>{form.description}</p>}
          </div>
          </div>
        <div className="product-submit desk-surface">
          {form.category && schema && <button className="attr-jump" onClick={() =>
            document.getElementById('product-specification')?.scrollIntoView({ block: 'start' })}>
            Характеристики <span>{Object.keys(schema.schema.properties ?? {}).filter(key => isAttributeFilled(form.attributes[key])).length} из {Object.keys(schema.schema.properties ?? {}).length}</span>
          </button>}
          <p aria-live="polite">{schemaLoading ? 'Загружаем характеристики…' : schemaError ?
            'Повторите загрузку характеристик' : invalidUsers ? 'Лимит пользователей должен быть целым числом от 0' : missing.length ? 'Заполните поля «' + missing.join('», «') + '»' : 'Обязательные поля заполнены'}</p>
          <div className="section-actions">
            <button disabled={creating} onClick={back}>Отмена</button>
            <ActionButton disabled={!canCreate} onClick={handleCreate}>
              {creating ? <Loader2 className="animate-spin" size={18}/> : product?<Save size={18}/>:<Plus size={18}/>}
              {product?(creating?'Сохраняем…':'Сохранить изменения'):creating ? 'Создаём…' : 'Создать продукт'}
            </ActionButton>
          </div>
        </div>
        </aside>
      </div>
    </div>
  );
}
