import { CopyField } from '@/shared/ui/CopyValue';
import { Phone, Mail, ChevronRight, Loader2, Users, GitBranch, ChevronDown, ChevronUp,
  Calendar } from 'lucide-react';
import type { useCounterpartiesModel } from '../model/useCounterpartiesModel';
import { HighlightText } from './HighlightText';
import { normalizeCounterpartyType } from '../lib/helpers';

export function CounterpartyList({ model }: { model: ReturnType<typeof useCounterpartiesModel> }) {
  const {
    loading, filteredCompanies, branchesByParent, hasSearch, companyMatchesSearch,
    branchMatchesSearch, expandedCompanies, navigate, getTypeIcon, search, formatDate,
    toggleCompany
  } = model;

  return (
    <div className="space-y-4">
      {loading && (
        <div className="flex justify-center py-2">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--text-primary)]/20" />
        </div>
      )}

      {filteredCompanies.map(company => {
        const branches = branchesByParent.get(company.id) || [];
        const hasBranches = branches.length > 0;

        const companyMatched = hasSearch ? companyMatchesSearch(company) : false;
        const matchedBranches = hasSearch ? branches.filter(branchMatchesSearch) : [];
        const hasMatchedBranch = matchedBranches.length > 0;

        const isExpanded = expandedCompanies.has(company.id) || hasMatchedBranch;

        const visibleBranches =
          hasSearch && hasMatchedBranch
            ? matchedBranches
            : branches;

        const hiddenBranchesCount =
          hasSearch && hasMatchedBranch
            ? branches.length - matchedBranches.length
            : 0;

        const contactPerson =
          (company as any).contact_person ||
          ((company as any).contact_persons?.[0] ?? null);

        return (
          <div
            key={company.id}
            className={`
              desk-surface rounded-2xl border overflow-hidden transition-all
              ${(companyMatched || hasMatchedBranch)
                ? ' '
                : 'border-[var(--border-color)]'
              }
            `}
          >
            {/* Main company */}
            <div
              className="p-5 sm:p-6 cursor-pointer transition-all hover:bg-[var(--hover-1)]"
              onClick={() => navigate(`/counterparties/${company.id}`)}
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[var(--hover-2)] flex items-center justify-center flex-shrink-0">
                  {getTypeIcon(company.counterparty_type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <h2 className="text-xl font-bold text-[var(--text-primary)] truncate">
                          <HighlightText text={company.name} query={search} />
                        </h2>

                        <span
                          className={`px-3 py-1 rounded-lg text-sm font-medium border ${
                            company.is_active ? 'status-resolved' : 'status-closed'
                          }`}
                        >
                          {company.is_active ? 'Активен' : 'Неактивен'}
                        </span>

                        {hasBranches && (
                          <span className="px-3 py-1 rounded-lg text-sm font-medium bg-[var(--hover-2)] text-[var(--text-primary)]/60 border border-[var(--border-color)]">
                            {branches.length} подраздел.
                          </span>
                        )}

                       
                      </div>

                      {company.legal_name && (
                        <p className="text-sm text-[var(--text-primary)]/50 truncate">
                          <HighlightText text={company.legal_name} query={search} />
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 mt-4">
                        <span className="px-3 py-1 rounded-lg text-sm bg-[var(--hover-2)] text-[var(--text-primary)]/70 border border-[var(--border-color)]">
                          {normalizeCounterpartyType(company.counterparty_type)}
                        </span>

                        <span className="px-3 py-1 rounded-lg text-sm bg-[var(--hover-2)] text-[var(--text-primary)]/70 border border-[var(--border-color)] font-mono">
                          <CopyField value={company.inn}>ИНН <HighlightText text={company.inn} query={search} /></CopyField>
                        </span>

                        {company.kpp && (
                          <span className="px-3 py-1 rounded-lg text-sm bg-[var(--hover-2)] text-[var(--text-primary)]/70 border border-[var(--border-color)] font-mono">
                            <CopyField value={company.kpp}>КПП {company.kpp}</CopyField>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm text-[var(--text-primary)]/45">
                        {company.phone && (
                          <span className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <Phone className="w-4 h-4" />
                            <CopyField value={company.phone}><HighlightText text={company.phone} query={search} /></CopyField>
                          </span>
                        )}

                        {company.email && (
                          <span className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <Mail className="w-4 h-4" />
                            <CopyField value={company.email}><HighlightText text={company.email} query={search} /></CopyField>
                          </span>
                        )}

                        {contactPerson?.full_name && (
                          <span className="flex items-center gap-1.5">
                            <Users className="w-4 h-4" />
                            {contactPerson.full_name}
                          </span>
                        )}

                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          {formatDate(company.created_at)}
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {hasBranches && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompany(company.id);
                          }}
                          className="flex items-center gap-2 px-3.5 py-2 rounded-xl
                                     bg-[var(--hover-2)] hover:bg-[var(--hover-3)]
                                     text-[var(--text-primary)]/70 hover:text-[var(--text-primary)] transition-colors text-sm font-medium"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              <span>Скрыть</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              <span>Подразделения</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/counterparties/${company.id}`);
                        }}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl
                                   bg-[var(--accent-soft)] hover:bg-[var(--accent-glow)]
                                   text-[var(--accent)] hover:text-[var(--accent)] transition-colors border border-[var(--accent)]/10 text-sm font-medium"
                      >
                        <span>Открыть</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Branches */}
            {hasBranches && isExpanded && (
              <div className="border-t border-[var(--border-color)] bg-[var(--hover-1)] px-5 sm:px-6 py-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-5 rounded-full bg-red-500" />
                    <p className="text-sm font-semibold text-[var(--text-primary)]/75 flex items-center gap-2">
                      <GitBranch className="w-4 h-4" />
                      Подразделения
                    </p>
                  </div>

                  
                </div>

                <div className="space-y-2.5">
                  {visibleBranches.map(branch => {
                    const branchIsMatched = hasSearch ? branchMatchesSearch(branch) : false;

                    return (
                      <div key={branch.id} role="link" tabIndex={0}
                        onKeyDown={e=>{if(e.target===e.currentTarget && e.key==='Enter')navigate('/counterparties/'+branch.id)}}
                        onClick={() => navigate(`/counterparties/${branch.id}`)}
                        className={`
                          w-full flex items-start gap-3 p-4 rounded-xl border text-left transition-all
                          ${branchIsMatched
                            ? 'bg-[var(--hover-1)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                            : 'bg-[var(--hover-1)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                          }
                        `}
                      >
                        <div className="w-10 h-10 rounded-xl bg-[var(--hover-2)] flex items-center justify-center flex-shrink-0">
                          {getTypeIcon(branch.counterparty_type, 'sm')}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="text-base font-semibold text-[var(--text-primary)] truncate">
                              <HighlightText text={branch.name} query={search} />
                            </span>

                            <span className="px-2.5 py-1 rounded-lg text-sm bg-[var(--hover-2)] text-[var(--text-primary)]/45 border border-[var(--border-color)]">
                              подразделение
                            </span>

                            
                          </div>

                          {branch.legal_name && (
                            <p className="text-sm text-[var(--text-primary)]/45 truncate mb-2">
                              <HighlightText text={branch.legal_name} query={search} />
                            </p>
                          )}

                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-[var(--text-primary)]/40">
                            <span className="font-mono">
                              <CopyField value={branch.inn}>ИНН <HighlightText text={branch.inn} query={search} /></CopyField>
                            </span>
                            {branch.kpp && <span className="font-mono"><CopyField value={branch.kpp}>КПП {branch.kpp}</CopyField></span>}
                            {branch.phone && <span><CopyField value={branch.phone}><HighlightText text={branch.phone} query={search} /></CopyField></span>}
                            {branch.email && <span><CopyField value={branch.email}><HighlightText text={branch.email} query={search} /></CopyField></span>}
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-[var(--text-primary)]/20 flex-shrink-0 mt-1" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
