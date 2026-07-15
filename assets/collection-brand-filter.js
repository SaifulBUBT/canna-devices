document.addEventListener('DOMContentLoaded', async () => {
  if (!window.collectionData) return;

  const { shop, handle, token, apiVersion } = window.collectionData;

  const ENDPOINT =
    `https://${shop}/api/${apiVersion}/graphql.json`;

  try {

    /* -----------------------------
       STEP 1: GET ALL BRAND FILTERS
    ------------------------------ */

    const filtersQuery = `
      query {
        collection(handle: "${handle}") {
          products(first: 1) {
            filters {
              id
              label
              values {
                label
                count
              }
            }
          }
        }
      }
    `;

    const filtersResponse = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token
      },
      body: JSON.stringify({
        query: filtersQuery
      })
    });

    const filtersData =
      await filtersResponse.json();

    const brandFilter =
      filtersData.data.collection.products.filters.find(
        filter =>
          filter.id ===
          'filter.p.m.custom.brand'
      );

    if (!brandFilter) {
      console.log('Brand filter not found');
      return;
    }

    const allBrands =
      brandFilter.values.map(
        value => value.label
      );

    /* -----------------------------
       STEP 2: PRIORITY ORDER
    ------------------------------ */

    const priorityBrands = [
      'Canna Devices',
      'Honeybee Herb'
    ];

    const lastBrand =
      'Green Flower';

    const otherBrands =
      allBrands.filter(
        brand =>
          !priorityBrands.includes(brand) &&
          brand !== lastBrand
      );

    const orderedBrands = [
      ...priorityBrands,
      ...otherBrands,
      lastBrand
    ];

    /* -----------------------------
       STEP 3: STATE
    ------------------------------ */

    let currentBrandIndex = 0;
    let currentCursor = null;

    const allProducts = [];

    /* -----------------------------
       STEP 4: QUERY BUILDER
    ------------------------------ */

    function buildProductsQuery(
      brand,
      cursor = null
    ) {

      return `
      query {
        collection(handle: "${handle}") {
          id
          title
          products(
            first: 12
            ${
              cursor
                ? `after: "${cursor}"`
                : ''
            }
            filters: [
              {
                productMetafield: {
                  namespace: "custom"
                  key: "brand"
                  value: "${brand}"
                }
              }
            ]
          ) {

            pageInfo {
              hasNextPage
              endCursor
            }

            edges {
              node {
                id
                title
                handle
                vendor

                brandMetafield: metafield(
                  namespace: "custom"
                  key: "brand"
                ) {
                  value
                }

                images(first: 1) {
                  edges {
                    node {
                      url
                      altText
                    }
                  }
                }

                priceRange {
                  minVariantPrice {
                    amount
                    currencyCode
                  }
                }

 variants(first: 50) {
            edges {
              node {
                id 
                title 
                sku 
                availableForSale 

              
              
                price {
                  amount
                  currencyCode
                }

               
                image {
                  url
                  altText
                }
              }
            }
          }


              }
            }
          }
        }
      }
      `;
    }



    /* -----------------------------
       STEP 5: LOAD ALL BRANDS
    ------------------------------ */

    async function loadProducts() {

      if (
        currentBrandIndex >=
        orderedBrands.length
      ) {

        console.log(
          'ALL PRODUCTS LOADED'
        );

        console.log(allProducts);

        return;
      }

      const brand =
        orderedBrands[currentBrandIndex];

      console.log(
        'Fetching Brand:',
        brand
      );

      const query =
        buildProductsQuery(
          brand,
          currentCursor
        );

      const response =
        await fetch(ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            'X-Shopify-Storefront-Access-Token':
              token
          },
          body: JSON.stringify({
            query
          })
        });

      const result =
        await response.json();

      const products =
        result.data.collection.products;

      const nodes =
        products.edges.map(
          edge => edge.node
        );

      allProducts.push(...nodes);

      console.log(
        `${brand} => ${nodes.length} products`
      );

      if (
        products.pageInfo.hasNextPage
      ) {

        currentCursor =
          products.pageInfo.endCursor;

      } else {

        currentBrandIndex++;
        currentCursor = null;
      }

      await loadProducts();
    }

    /* -----------------------------
       START
    ------------------------------ */

    await loadProducts();

  } catch (error) {
    console.error(error);
  }
});