import React, { useState } from 'react';

/**
 * ============================================================================
 * SpendWise – Category Management Component
 * Module: Categories & Transaction History (Member 3 Responsibility)
 * ============================================================================
 * Allows the user to:
 * 1. View all available income and expense categories.
 * 2. Filter categories by type (All, Expense, Income).
 * 3. Add a new custom category with validation.
 * 4. Edit an existing category (name, type).
 * 5. Delete a category with automatic orphan transaction re-assignment
 *    to the default 'Uncategorised' category.
 * ============================================================================
 */
const DEFAULT_CATEGORY_NAMES = new Set(['uncategorised', 'uncategorised income']);

export default function CategoryManager({
  categories = [],
  transactions = [],
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCategoriesChanged,
  isLoading = false,
  showNotification
}) {
  // Filter pill state: 'All' | 'Expense' | 'Income'
  const [typeFilter, setTypeFilter] = useState('All');

  // Search within categories
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  // Form states for Add / Edit
  const [nameInput, setNameInput] = useState('');
  const [typeInput, setTypeInput] = useState('Expense');
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Map transaction count by category
  const transactionCounts = React.useMemo(() => {
    const counts = {};
    for (const tx of transactions) {
      if (tx.categoryId) {
        counts[tx.categoryId] = (counts[tx.categoryId] || 0) + 1;
      } else if (tx.category) {
        const catNameLower = typeof tx.category === 'string' ? tx.category.toLowerCase() : '';
        counts[catNameLower] = (counts[catNameLower] || 0) + 1;
      }
    }
    return counts;
  }, [transactions]);

  const getTxCountForCategory = (cat) => {
    return transactionCounts[cat.id] || transactionCounts[cat.name.toLowerCase()] || 0;
  };

  // Filtered categories according to current pill and search query
  const filteredCategories = categories.filter((cat) => {
    // 1. Type filter
    if (typeFilter !== 'All') {
      if (!cat.type || cat.type.toLowerCase() !== typeFilter.toLowerCase()) {
        return false;
      }
    }
    // 2. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return cat.name.toLowerCase().includes(q);
    }
    return true;
  });

  // Category counts
  const expenseCount = categories.filter((c) => c.type === 'Expense').length;
  const incomeCount = categories.filter((c) => c.type === 'Income').length;

  // Open Add Modal
  const openAddModal = () => {
    setNameInput('');
    // Default the type input to the active filter if selected, otherwise 'Expense'
    setTypeInput(typeFilter === 'Income' ? 'Income' : 'Expense');
    setFormError('');
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setNameInput(cat.name);
    setTypeInput(cat.type);
    setFormError('');
  };

  // Open Delete Modal
  const openDeleteModal = (cat) => {
    setDeletingCategory(cat);
    setDeleteError('');
  };

  // Handle Add Category Submission
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();

    if (!trimmed) {
      setFormError('Category name is required and cannot be empty.');
      return;
    }

    if (trimmed.length > 50) {
      setFormError('Category name cannot exceed 50 characters.');
      return;
    }

    // Check duplicate locally (case-insensitive)
    const duplicate = categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setFormError(`Category '${trimmed}' already exists. Please choose a different name.`);
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      if (onAddCategory) {
        await onAddCategory({ name: trimmed, type: typeInput });
      }
      setIsAddModalOpen(false);
      setNameInput('');

      // If user was viewing a different type filter, switch to 'All' or the added type so it's visible
      if (typeFilter !== 'All' && typeFilter.toLowerCase() !== typeInput.toLowerCase()) {
        setTypeFilter(typeInput);
      }

      if (onCategoriesChanged) {
        onCategoriesChanged();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Edit Category Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();

    if (!trimmed) {
      setFormError('Category name cannot be empty.');
      return;
    }

    if (trimmed.length > 50) {
      setFormError('Category name cannot exceed 50 characters.');
      return;
    }

    // Check duplicate locally (excluding current category)
    const duplicate = categories.some(
      (c) =>
        c.id !== editingCategory.id &&
        c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setFormError(`Another category named '${trimmed}' already exists.`);
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      if (onUpdateCategory) {
        await onUpdateCategory(editingCategory.id, {
          name: trimmed,
          type: typeInput
        });
      }
      setEditingCategory(null);
      if (onCategoriesChanged) {
        onCategoriesChanged();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to update category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Confirmation
  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    setIsSubmitting(true);
    setDeleteError('');
    try {
      if (onDeleteCategory) {
        await onDeleteCategory(deletingCategory.id);
      }
      setDeletingCategory(null);
      if (onCategoriesChanged) {
        onCategoriesChanged();
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="category-manager-container">
      {/* Top Header & Actions Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--gray-900)' }}>
              🏷️ Category Management
            </h2>
            <p style={{ fontSize: 13, color: 'var(--gray-500)', margin: '4px 0 0 0' }}>
              Organize your income and expenses into clear budgeting categories.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddModal}
            id="btn-add-category"
          >
            <span>+</span> Add Category
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="filters-toolbar" style={{ borderTop: '1px solid var(--gray-200)', paddingTop: 16 }}>
          {/* Type Filter Pills */}
          <div className="type-pills">
            <button
              type="button"
              className={`type-pill ${typeFilter === 'All' ? 'active' : ''}`}
              onClick={() => setTypeFilter('All')}
            >
              All Categories ({categories.length})
            </button>
            <button
              type="button"
              className={`type-pill ${typeFilter === 'Expense' ? 'active' : ''}`}
              onClick={() => setTypeFilter('Expense')}
            >
              🛒 Expenses ({expenseCount})
            </button>
            <button
              type="button"
              className={`type-pill ${typeFilter === 'Income' ? 'active' : ''}`}
              onClick={() => setTypeFilter('Income')}
            >
              💵 Income ({incomeCount})
            </button>
          </div>

          {/* Quick Search Box */}
          <div className="search-box" style={{ maxWidth: 260 }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}
              >
                ✕
              </button>
            )}
          </div>

          <div style={{ fontSize: 12, color: 'var(--gray-500)', fontWeight: 500, marginLeft: 'auto' }}>
            Showing {filteredCategories.length} of {categories.length} categories
          </div>
        </div>
      </div>

      {/* Categories Table Card */}
      <div className="card">
        {isLoading ? (
          <div className="empty-state">
            <div className="empty-state-icon">⏳</div>
            <h3>Loading Categories...</h3>
            <p>Fetching categories from the SpendWise database</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏷️</div>
            <h3>No Categories Found</h3>
            <p>
              {searchQuery
                ? `No categories matching "${searchQuery}".`
                : 'There are no categories for the selected filter.'}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openAddModal}
              style={{ marginTop: 12 }}
            >
              + Add New Category
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="transaction-table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>ID</th>
                  <th>Category Name</th>
                  <th style={{ width: 140 }}>Classification</th>
                  <th style={{ width: 140 }}>Usage</th>
                  <th style={{ width: 150 }}>Role</th>
                  <th style={{ textAlign: 'center', width: 160 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((cat) => {
                  const isDefault = DEFAULT_CATEGORY_NAMES.has(cat.name.toLowerCase());
                  const isIncome = cat.type === 'Income';
                  const txCount = getTxCountForCategory(cat);

                  return (
                    <tr key={cat.id}>
                      {/* ID */}
                      <td style={{ color: 'var(--gray-500)', fontWeight: 600, fontSize: 13 }}>
                        #{cat.id}
                      </td>

                      {/* Name */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: 18 }}>
                            {isDefault ? '📁' : isIncome ? '💵' : '🛒'}
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--gray-900)' }}>
                            {cat.name}
                          </span>
                        </div>
                      </td>

                      {/* Classification Badge */}
                      <td>
                        <span
                          className={`badge ${
                            isIncome ? 'badge-income' : 'badge-expense'
                          }`}
                        >
                          {isIncome ? '● Income' : '● Expense'}
                        </span>
                      </td>

                      {/* Usage */}
                      <td>
                        <span style={{ fontSize: 13, color: txCount > 0 ? 'var(--gray-700)' : 'var(--gray-400)' }}>
                          {txCount} {txCount === 1 ? 'transaction' : 'transactions'}
                        </span>
                      </td>

                      {/* Role */}
                      <td>
                        {isDefault ? (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: '#e0e7ff',
                              color: '#3730a3',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px'
                            }}
                          >
                            Default Fallback
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                            Standard Category
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => openEditModal(cat)}
                            title={isDefault ? 'Default category name cannot be edited' : 'Edit Category'}
                            disabled={isDefault}
                            style={{
                              opacity: isDefault ? 0.35 : 1,
                              cursor: isDefault ? 'not-allowed' : 'pointer'
                            }}
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="btn-icon delete"
                            onClick={() => openDeleteModal(cat)}
                            title={
                              isDefault
                                ? 'The default fallback category cannot be deleted'
                                : 'Delete Category'
                            }
                            disabled={isDefault}
                            style={{
                              opacity: isDefault ? 0.35 : 1,
                              cursor: isDefault ? 'not-allowed' : 'pointer'
                            }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 1. ADD CATEGORY MODAL */}
      {/* ===================================================================== */}
      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={() => !isSubmitting && setIsAddModalOpen(false)}>
          <div
            className="modal-dialog"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                <span style={{ color: 'var(--primary)' }}>🏷️</span> Add New Category
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => !isSubmitting && setIsAddModalOpen(false)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                {formError && (
                  <div
                    style={{
                      padding: '10px 14px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 'var(--radius-sm, 6px)',
                      color: 'var(--danger-700, #b91c1c)',
                      fontSize: 13,
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <span>⚠️</span>
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="new-cat-name">
                    Category Name <span className="required">*</span>
                  </label>
                  <input
                    id="new-cat-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Gym & Sports, Books, Utilities"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (formError) setFormError('');
                    }}
                    autoFocus
                    disabled={isSubmitting}
                  />
                </div>

                <div className="form-group" style={{ marginTop: 16 }}>
                  <label className="form-label">Category Classification</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <label
                      style={{
                        padding: '12px 14px',
                        border: `2px solid ${
                          typeInput === 'Expense'
                            ? 'var(--danger-500, #ef4444)'
                            : 'var(--gray-200)'
                        }`,
                        borderRadius: 'var(--radius-md, 10px)',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: typeInput === 'Expense' ? '#fef2f2' : 'transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="add-cat-type"
                        value="Expense"
                        checked={typeInput === 'Expense'}
                        onChange={() => setTypeInput('Expense')}
                        disabled={isSubmitting}
                      />
                      <span style={{ fontWeight: 600, color: typeInput === 'Expense' ? '#b91c1c' : 'var(--gray-700)' }}>
                        🛒 Expense
                      </span>
                    </label>

                    <label
                      style={{
                        padding: '12px 14px',
                        border: `2px solid ${
                          typeInput === 'Income'
                            ? 'var(--success-500, #10b981)'
                            : 'var(--gray-200)'
                        }`,
                        borderRadius: 'var(--radius-md, 10px)',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: typeInput === 'Income' ? '#ecfdf5' : 'transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="add-cat-type"
                        value="Income"
                        checked={typeInput === 'Income'}
                        onChange={() => setTypeInput('Income')}
                        disabled={isSubmitting}
                      />
                      <span style={{ fontWeight: 600, color: typeInput === 'Income' ? '#047857' : 'var(--gray-700)' }}>
                        💵 Income
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Creating...' : '+ Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. EDIT CATEGORY MODAL */}
      {/* ===================================================================== */}
      {editingCategory && (
        <div className="modal-backdrop" onClick={() => !isSubmitting && setEditingCategory(null)}>
          <div
            className="modal-dialog"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                <span style={{ color: 'var(--primary)' }}>✏️</span> Edit Category #{editingCategory.id}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => !isSubmitting && setEditingCategory(null)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {formError && (
                  <div
                    style={{
                      padding: '10px 14px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 'var(--radius-sm, 6px)',
                      color: 'var(--danger-700, #b91c1c)',
                      fontSize: 13,
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <span>⚠️</span>
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-cat-name">
                    Category Name <span className="required">*</span>
                  </label>
                  <input
                    id="edit-cat-name"
                    type="text"
                    className="form-input"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (formError) setFormError('');
                    }}
                    autoFocus
                    disabled={isSubmitting}
                  />
                </div>

                <div className="form-group" style={{ marginTop: 16 }}>
                  <label className="form-label">Category Classification</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <label
                      style={{
                        padding: '12px 14px',
                        border: `2px solid ${
                          typeInput === 'Expense'
                            ? 'var(--danger-500, #ef4444)'
                            : 'var(--gray-200)'
                        }`,
                        borderRadius: 'var(--radius-md, 10px)',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: typeInput === 'Expense' ? '#fef2f2' : 'transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="edit-cat-type"
                        value="Expense"
                        checked={typeInput === 'Expense'}
                        onChange={() => setTypeInput('Expense')}
                        disabled={isSubmitting}
                      />
                      <span style={{ fontWeight: 600, color: typeInput === 'Expense' ? '#b91c1c' : 'var(--gray-700)' }}>
                        🛒 Expense
                      </span>
                    </label>

                    <label
                      style={{
                        padding: '12px 14px',
                        border: `2px solid ${
                          typeInput === 'Income'
                            ? 'var(--success-500, #10b981)'
                            : 'var(--gray-200)'
                        }`,
                        borderRadius: 'var(--radius-md, 10px)',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: typeInput === 'Income' ? '#ecfdf5' : 'transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="edit-cat-type"
                        value="Income"
                        checked={typeInput === 'Income'}
                        onChange={() => setTypeInput('Income')}
                        disabled={isSubmitting}
                      />
                      <span style={{ fontWeight: 600, color: typeInput === 'Income' ? '#047857' : 'var(--gray-700)' }}>
                        💵 Income
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingCategory(null)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. DELETE CONFIRMATION MODAL */}
      {/* ===================================================================== */}
      {deletingCategory && (
        <div className="modal-backdrop" onClick={() => !isSubmitting && setDeletingCategory(null)}>
          <div
            className="modal-dialog"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                <span style={{ color: 'var(--danger)' }}>⚠️</span> Delete Category
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => !isSubmitting && setDeletingCategory(null)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <div className="modal-body">
              {deleteError && (
                <div
                  style={{
                    padding: '10px 14px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 'var(--radius-sm, 6px)',
                    color: 'var(--danger-700, #b91c1c)',
                    fontSize: 13,
                    marginBottom: 16
                  }}
                >
                  ⚠️ {deleteError}
                </div>
              )}

              <p style={{ fontSize: 14, color: 'var(--gray-800)', margin: '0 0 12px 0' }}>
                Are you sure you want to delete the category{' '}
                <strong>"{deletingCategory.name}"</strong>?
              </p>

              <div
                style={{
                  padding: '12px 16px',
                  background: '#fef3c7',
                  border: '1px solid #fde68a',
                  borderRadius: 8,
                  fontSize: 13,
                  color: '#92400e',
                  lineHeight: 1.5
                }}
              >
                <strong>ℹ️ Safe Deletion Policy:</strong>
                <div style={{ marginTop: 4 }}>
                  {getTxCountForCategory(deletingCategory) > 0 ? (
                    <span>
                      This category is currently linked to <strong>{getTxCountForCategory(deletingCategory)} transaction(s)</strong>.
                      They will not be deleted; instead, they will be safely reassigned to{' '}
                      <strong>"{deletingCategory.type === 'Income' ? 'Uncategorised Income' : 'Uncategorised'}"</strong>.
                    </span>
                  ) : (
                    <span>
                      Any transactions linked to <em>"{deletingCategory.name}"</em> will be safely reassigned to the default fallback category so no financial records are lost.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeletingCategory(null)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConfirm}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Delete & Reassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
