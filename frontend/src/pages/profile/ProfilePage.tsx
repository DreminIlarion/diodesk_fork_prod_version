import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Camera, Loader2, CalendarDays, AtSign, Bell, Mail, Building2, Trash2, ShieldCheck, Phone } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { authApi } from '@/entities/api/client';
import { companyDetail } from '@/entities/api/directories';
import { CopyField, ContactLink } from '@/shared/ui/CopyValue';
import { useToast } from '@/shared/ui/use-toast';
import './profile.css';

const ROLE_LABELS: Record<string, string> = {
  customer: 'Клиент',
  customer_admin: 'Администратор клиента',
  support_agent: 'Агент поддержки',
  support_manager: 'Менеджер поддержки',
  executor: 'Исполнитель',
  admin: 'Администратор системы',
  developer: 'Разработчик',
  account_manager: 'Аккаунт-менеджер',
  finance: 'Финансы',
};

const getRoleLabel = (role: string): string =>
  ROLE_LABELS[role] || role;

/* ═══════════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════════ */

function getInitials(name?: string | null): string {
  if (!name?.trim()) return '?';

  const parts = name.trim().split(/\s+/);

  if (parts.length >= 2) {
    return (
      parts[0][0] + parts[1][0]
    ).toUpperCase();
  }

  return parts[0].slice(0, 2).toUpperCase();
}

function formatDate(date?: string | null): string {
  if (!date) return 'Не указана';

  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const { toast } = useToast();

  const client = useQueryClient();
  const uid = user?.id || user?.user_id;
  const profileKey = ['users', 'profile', uid];
  const result = useQuery({
    queryKey: profileKey, enabled: !!uid,
    queryFn: () => authApi.getMyProfile(),
  });
  const profile = result.data ?? user;
  const loading = result.isLoading && !profile;
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const roles: string[] = profile?.roles?.length ? profile.roles : profile?.role ? [profile.role] : [];

  const isCustomer =
    roles.includes('customer') ||
    roles.includes('customer_admin');

  const companyId = isCustomer ? profile?.counterparty_id || '' : '';
  const company = useQuery({ ...companyDetail(companyId), enabled: !!companyId });
  const org = company.data;

  useEffect(() => {
    if (result.data && result.data.id === uid) setUser(result.data);
    if (result.isError) toast({
      title: 'Ошибка', description: 'Не удалось загрузить данные профиля', variant: 'destructive',
    });
  }, [result.data, result.isError, uid, toast, setUser]);

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    event.target.value = '';
    if (!file || uploading) return;

    if (file.type && !['image/jpeg','image/png','image/webp'].includes(file.type)) {
      toast({
        title: 'Неверный формат',
        description: 'Выберите JPEG, PNG или WebP',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'Файл слишком большой',
        description: 'Максимальный размер изображения — 5 МБ',
        variant: 'destructive',
      });
      return;
    }

    await saveAvatar(file);
  };

  const saveAvatar = async (file?: File) => {
    if (uploading) return;
    setUploading(true);

    try {
      const updatedProfile =
        file ? await authApi.uploadAvatar(file) : await authApi.removeAvatar();
      if (useAuthStore.getState().user?.email !== updatedProfile.email) return;

      const newProfile = {
        ...profile!,
        ...updatedProfile,
      };

      client.setQueryData(profileKey, newProfile);
      setUser(newProfile);

      toast({
        variant: 'success',
        title: file ? 'Фотография обновлена' : 'Фотография удалена',
      });
    } catch {
      toast({
        title: 'Ошибка',
        description: file ? 'Не удалось загрузить фотографию' : 'Не удалось удалить фотографию',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);

      // Позволяет повторно выбрать тот же файл
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="w-9 h-9 text-[var(--accent)] animate-spin" />
      </div>
    );
  }

  const displayName =
    profile?.full_name ||
    profile?.username ||
    'Пользователь';

  return <div className="desk-section account-page">
    <header className="account-title">
      <h1>Мой профиль</h1>
      <Link to="/notifications"><Bell size={17}/>Уведомления</Link>
    </header>
    <div className="account-grid">
      <section className="account-panel account-person">
        <div className="account-portrait">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt=""/> : getInitials(displayName)}
        </div>
        <div>
          <h2>{displayName}</h2>
          <ul aria-label="Роли">{roles.map(role => <li key={role}>{getRoleLabel(role)}</li>)}</ul>
          <p><CalendarDays size={15}/>Регистрация · {formatDate(profile?.created_at)}</p>
        </div>
        <div className="account-photo">
          <input hidden ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload}/>
          <div>
            <button disabled={uploading} onClick={()=>fileInputRef.current?.click()}>
              {uploading ? <Loader2 className="animate-spin" size={17}/> : <Camera size={17}/>}
              {profile?.avatar_url ? 'Изменить фото' : 'Добавить фото'}
            </button>
            {profile?.avatar_url && <button title="Удалить фото" aria-label="Удалить фото" disabled={uploading}
              onClick={()=>void saveAvatar()}><Trash2 size={17}/></button>}
          </div>
          <small>JPEG, PNG или WebP до 5 МБ</small>
        </div>
      </section>

      <div className="account-details">
      <section className="account-panel account-login">
        <h2><ShieldCheck size={20}/>Данные для входа</h2>
        <p>Для входа подойдёт логин или электронная почта.</p>
        <dl>
          <div><dt><AtSign size={16}/>Логин</dt><dd>{profile?.username ? <CopyField value={profile.username}/> : 'Не указан'}</dd></div>
          <div><dt><Mail size={16}/>Электронная почта</dt><dd>{profile?.email ? <CopyField value={profile.email}/> : 'Не указана'}</dd></div>
        </dl>
      </section>

      {isCustomer && <section className="account-panel account-company">
        <h2><Building2 size={20}/>Мой контрагент</h2>
        {!companyId ? <p>К профилю пока не привязан контрагент. Обратитесь к администратору.</p>
          : org ? <>
            <h3>{org.name}</h3>
            {org.legal_name && org.legal_name !== org.name && <p>{org.legal_name}</p>}
            <dl className="account-codes">
              {org.inn && <div><dt>ИНН</dt><dd><CopyField value={String(org.inn)}/></dd></div>}
              {org.kpp && <div><dt>КПП</dt><dd><CopyField value={String(org.kpp)}/></dd></div>}
            </dl>
            {org.phone && <div><ContactLink href={'tel:'+org.phone}><Phone size={16}/>{org.phone}</ContactLink></div>}
            {org.email && <div><ContactLink href={'mailto:'+org.email}><Mail size={16}/>{org.email}</ContactLink></div>}
            <Link to="/my-company">Карточка контрагента <ArrowUpRight size={17}/></Link>
          </> : company.isError ? <div role="alert">Не удалось загрузить контрагента. <button onClick={()=>void company.refetch()}>Повторить</button></div>
          : <p role="status">Загружаем данные организации…</p>}
      </section>}

        <p className="account-help">Чтобы изменить личные данные или роли, обратитесь к администратору системы.</p>
      </div>
    </div>
  </div>;
}
