import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { createProduct, getProduct, updateProduct } from '../api/product.api';
import { getCategories } from '../api/category.api';
import { mediaUrl, one, uploadImage } from '../api/upload.api';
import type { Category } from '../types/category';
import type { StrapiImage } from '../types/product';

const MAX_MB = 5;

export default function ProductEdit() {
  const { id } = useParams(); // documentId, only present when editing
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('');

  const [existingImage, setExistingImage] = useState<StrapiImage | null>(null);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const cats = await getCategories();
        if (cancelled) return;
        setCategories(cats);

        if (id) {
          const p = await getProduct(id);
          if (cancelled) return;
          setTitle(p.title);
          setDescription(p.description ?? '');
          setPrice(String(p.price));
          setStock(p.stock !== undefined && p.stock !== null ? String(p.stock) : '');
          setCategory(one(p.category)?.documentId ?? '');
          setExistingImage(one(p.image));
        }
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError('Product not found, or it belongs to another user.');
        } else {
          setError('Could not load the form data.');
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

  // Free the temporary preview URL when it changes
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_MB} MB.`);
      return;
    }

    setError('');
    setNewFile(file);
    setRemoveImage(false);
    setPreview(URL.createObjectURL(file));
    e.target.value = ''; // lets the same file be chosen again later
  };

  const clearImage = () => {
    setNewFile(null);
    setPreview('');
    setRemoveImage(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      // undefined = leave the image unchanged, null = remove it
      let image: number | null | undefined;
      if (newFile) {
        const uploaded = await uploadImage(newFile);
        image = uploaded.id;
      } else if (removeImage) {
        image = null;
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        stock: stock === '' ? undefined : Number(stock),
        category: category || null,
        ...(image !== undefined ? { image } : {}),
      };

      if (id) await updateProduct(id, payload);
      else await createProduct(payload);
      navigate('/products', { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 403) {
          setError('Permission denied. Check the Authenticated role (Product and Upload).');
        } else {
          setError(err.response?.data?.error?.message ?? 'Could not save the product');
        }
      } else {
        setError('Something went wrong');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading">Loading...</div>
      </>
    );
  }

  const shownImage =
    preview || (!removeImage && existingImage ? mediaUrl(existingImage.url) : '');

  return (
    <>
      <Navbar />
      <div className="container">
        <Link to="/products" className="back-link">← Back to products</Link>

        <form className="form-card" onSubmit={handleSubmit}>
          <h2>{isEdit ? 'Edit product' : 'Add a new product'}</h2>
          <p className="page-sub" style={{ marginBottom: 24 }}>
            {isEdit ? 'Update the details below.' : 'Fill in the details below.'}
          </p>

          {error && <div className="alert">{error}</div>}

          <div className="field">
            <label>Product image</label>
            <div className="image-box">
              {shownImage ? (
                <img src={shownImage} alt="Product preview" className="image-preview" />
              ) : (
                <div className="image-placeholder">🖼️ No image selected</div>
              )}
              <div className="image-actions">
                <label className="btn btn-outline file-btn">
                  {shownImage ? 'Change image' : 'Choose image'}
                  <input type="file" accept="image/*" onChange={handleFile} hidden />
                </label>
                {shownImage && (
                  <button type="button" className="link-btn danger" onClick={clearImage}>
                    Remove
                  </button>
                )}
                <span className="hint">JPG, PNG or WebP, up to {MAX_MB} MB</span>
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. iPhone 15"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the product"
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="price">Price ($)</label>
              <input
                id="price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="stock">Stock</label>
              <input
                id="stock"
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.documentId} value={c.documentId}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-actions">
            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}
            </button>
            <Link to="/products" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </>
  );
}