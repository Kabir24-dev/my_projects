import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { deleteProduct, getProducts } from '../api/product.api';
import { mediaUrl, one } from '../api/upload.api';
import type { Product } from '../types/product';

const PAGE_SIZE = 9;

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Wait 400 ms after typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Load products whenever page, search or reloadKey changes
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getProducts(page, PAGE_SIZE, search);
        if (cancelled) return;
        setProducts(res.data);
        setPageCount(Math.max(res.meta.pagination.pageCount, 1));
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err)) {
          if (err.response?.status === 403) {
            setError('You do not have permission to view products. Check the Authenticated role in Strapi.');
          } else {
            setError(err.response?.data?.error?.message ?? 'Could not load products');
          }
        } else {
          setError('Could not load products');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, search, reloadKey]);

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    try {
      await deleteProduct(p.documentId);
      if (products.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        setError('You do not have permission to delete products.');
      } else {
        setError('Delete failed');
      }
    }
  };

  return (
    <>
      <Navbar />

      <div className="container">
        <div className="toolbar">
          <div>
            <h1 className="page-title">My products</h1>
            <p className="page-sub">Add, edit and remove your own products</p>
          </div>
          <Link to="/products/new" className="btn btn-add">+ Add product</Link>
        </div>

        <input
          className="search"
          type="search"
          placeholder="Search your products by title..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        {error && <div className="alert">{error}</div>}

        {loading ? (
          <div className="loading">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📦</div>
            <p>
              {search
                ? 'No products match your search.'
                : 'You have no products yet. Click "Add product" to create one.'}
            </p>
          </div>
        ) : (
          <div className="grid">
            {products.map((p) => {
              const img = one(p.image);
              const cat = one(p.category);

              return (
                <div className="card" key={p.documentId}>
                  {img ? (
                    <img className="card-img" src={mediaUrl(img.url)} alt={p.title} />
                  ) : (
                    <div className="card-img card-img-empty">🖼️</div>
                  )}

                  <div className="card-top">
                    {cat ? (
                      <span className="badge">{cat.name}</span>
                    ) : (
                      <span className="badge badge-muted">No category</span>
                    )}
                    <span className="stock">
                      {p.stock !== undefined && p.stock !== null ? `${p.stock} in stock` : ''}
                    </span>
                  </div>

                  <h3 className="card-title">
                    <Link to={`/products/${p.documentId}`}>{p.title}</Link>
                  </h3>
                  <p className="card-desc">{p.description || 'No description'}</p>

                  <div className="card-bottom">
                    <span className="price">${Number(p.price).toFixed(2)}</span>
                    <div className="actions">
                      <Link to={`/products/${p.documentId}/edit`} className="link-btn">
                        Edit
                      </Link>
                      <button className="link-btn danger" onClick={() => handleDelete(p)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {pageCount > 1 && (
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <span>Page {page} of {pageCount}</span>
            <button disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </>
  );
}