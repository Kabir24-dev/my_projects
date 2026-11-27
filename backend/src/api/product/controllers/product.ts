import { factories } from '@strapi/strapi';

const UID = 'api::product.product';

export default factories.createCoreController(UID as any, ({ strapi }: any) => {
  const docs = (): any => strapi.documents(UID);
  const POPULATE = ['category', 'image'];

  // Fields the browser may write. "owner" is NEVER accepted from the browser.
  const pick = (body: any) => {
    const out: any = {};
    for (const key of ['title', 'description', 'price', 'stock']) {
      if (body[key] !== undefined) out[key] = body[key];
    }
    if (body.category !== undefined) out.category = body.category || null;
    if (body.image === null) out.image = null; // remove the image
    return out;
  };

  // The product, only if it belongs to this user
  const getOwned = async (documentId: string, user: any) => {
    const entry = await docs().findOne({
      documentId,
      status: 'published',
      populate: ['owner', 'image'],
    });
    if (!entry || entry.owner?.documentId !== user.documentId) return null;
    return entry;
  };

  // The uploaded file, only if it exists and really is an image
  const getImageFile = async (id: any) => {
    const file = await strapi.db
      .query('plugin::upload.file')
      .findOne({ where: { id } });
    if (!file || !String(file.mime).startsWith('image/')) return null;
    return file;
  };

  // Delete a file from the media library (never blocks the request)
  const removeFile = async (file: any) => {
    if (!file) return;
    try {
      await strapi.plugin('upload').service('upload').remove(file);
    } catch (e) {
      strapi.log.warn('Could not remove an old image file');
    }
  };

  // Create or update, linking the image (tries documentId first, then id)
  const save = async (action: 'create' | 'update', params: any, file: any) => {
    if (!file) return docs()[action](params);
    try {
      return await docs()[action]({
        ...params,
        data: { ...params.data, image: file.documentId },
      });
    } catch (e) {
      return await docs()[action]({
        ...params,
        data: { ...params.data, image: file.id },
      });
    }
  };

  return {
    // GET /api/products -> only the logged-in user's products
    async find(ctx: any) {
      const user = ctx.state.user;
      if (!user) return super.find(ctx); // API token (admin tooling)

      const query: any = ctx.query || {};
      const page = Math.max(Number(query.pagination?.page) || 1, 1);
      const pageSize = Math.min(Number(query.pagination?.pageSize) || 25, 100);

      const filters: any = {
        $and: [query.filters || {}, { owner: { documentId: user.documentId } }],
      };

      const [data, total] = await Promise.all([
        docs().findMany({
          filters,
          sort: query.sort || 'createdAt:desc',
          populate: POPULATE,
          start: (page - 1) * pageSize,
          limit: pageSize,
          status: 'published',
        }),
        docs().count({ filters, status: 'published' }),
      ]);

      return {
        data,
        meta: {
          pagination: {
            page,
            pageSize,
            pageCount: Math.max(Math.ceil(total / pageSize), 1),
            total,
          },
        },
      };
    },

    // GET /api/products/:id -> only if it belongs to the user
    async findOne(ctx: any) {
      const user = ctx.state.user;
      if (!user) return super.findOne(ctx);

      const entry = await docs().findOne({
        documentId: ctx.params.id,
        status: 'published',
        populate: [...POPULATE, 'owner'],
      });
      if (!entry || entry.owner?.documentId !== user.documentId) {
        return ctx.notFound('Product not found');
      }
      const { owner, ...product } = entry;
      return { data: product, meta: {} };
    },

    // POST /api/products -> the owner is always the logged-in user
    async create(ctx: any) {
      const user = ctx.state.user;
      if (!user) return super.create(ctx);

      const raw = ctx.request.body?.data || {};
      const input = pick(raw);

      let file: any = null;
      if (raw.image) {
        file = await getImageFile(raw.image);
        if (!file) return ctx.badRequest('The selected file is not a valid image');
      }

      const entry = await save(
        'create',
        {
          data: { ...input, owner: user.documentId },
          status: 'published',
          populate: POPULATE,
        },
        file
      );
      return { data: entry, meta: {} };
    },

    // PUT /api/products/:id -> only the owner; replaces or removes the image
    async update(ctx: any) {
      const user = ctx.state.user;
      if (!user) return super.update(ctx);

      const owned = await getOwned(ctx.params.id, user);
      if (!owned) return ctx.notFound('Product not found');

      const raw = ctx.request.body?.data || {};
      const input = pick(raw);

      let file: any = null;
      if (raw.image) {
        file = await getImageFile(raw.image);
        if (!file) return ctx.badRequest('The selected file is not a valid image');
      }

      const entry = await save(
        'update',
        {
          documentId: ctx.params.id,
          data: input,
          status: 'published',
          populate: POPULATE,
        },
        file
      );

      // The image was replaced or removed -> delete the previous file
      const imageTouched = raw.image === null || Boolean(raw.image);
      if (imageTouched && owned.image && owned.image.id !== raw.image) {
        await removeFile(owned.image);
      }

      return { data: entry, meta: {} };
    },

    // DELETE /api/products/:id -> only the owner; also deletes the image file
    async delete(ctx: any) {
      const user = ctx.state.user;
      if (!user) return super.delete(ctx);

      const owned = await getOwned(ctx.params.id, user);
      if (!owned) return ctx.notFound('Product not found');

      await docs().delete({ documentId: ctx.params.id });
      await removeFile(owned.image);

      ctx.status = 204;
      ctx.body = null;
    },
  };
});