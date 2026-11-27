import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { deleteProduct, getProduct } from '../api/product.api';
import { mediaUrl, one } from '../api/upload.api';
import type { Product } from '../types/product';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      try {
        const p = await getProduct(id);
        if (!cancelled) setProduct(p);
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError('Product not found, or it belongs to another user.');
        } else {
          setError('Could not load the product.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!product) return;
    if (!window.confirm(`Delete "${product.title}"? This cannot be undone.`)) return;
    try {
      await deleteProduct(product.documentId);
      navigate('/products', { replace: true });
    } catch {
      setError('Delete failed');
    }
  };

  const img = one(product?.image);
  const cat = one(product?.category);

  return (
    <>
      <Navbar />
      <div className="container">
        <Link to="/products" className="back-link">← Back to products</Link>

        {loading && <div className="loading">Loading...</div>}
        {error && <div className="alert">{error}</div>}

        {product && (
          <div className="page-card">
            {img && (
              <img className="detail-img" src={mediaUrl(img.url)} alt={product.title} />
            )}

            {cat ? (
              <span className="badge">{cat.name}</span>
            ) : (
              <span className="badge badge-muted">No category</span>
            )}

            <h1 className="page-title" style={{ marginTop: 12 }}>{product.title}</h1>
            <div className="detail-price">${Number(product.price).toFixed(2)}</div>
            <p className="detail-desc">{product.description || 'No description'}</p>

            <dl className="detail-meta">
              <div>
                <dt>Stock</dt>
                <dd>{product.stock ?? '—'}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{cat?.name ?? '—'}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>
                  {product.createdAt
                    ? new Date(product.createdAt).toLocaleDateString()
                    : '—'}
                </dd>
              </div>
            </dl>

            <div className="form-actions" style={{ marginTop: 24 }}>
              <Link to={`/products/${product.documentId}/edit`} className="btn">
                Edit
              </Link>
              <button
                className="btn btn-secondary"
                style={{ color: 'var(--danger)' }}
                onClick={handleDelete}
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}