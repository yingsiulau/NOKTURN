import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"

const COUNTRIES = ["ch", "li"]
const CURRENCY = "chf"
const SHIPPING_PRICE = 9
const IMAGE_BASE = "https://yingsiulau.github.io/NOKTURN/img"

const SIZES = ["S", "M", "L", "XL", "2XL"]

// `id` matches the product ids in the storefront's index.html. Both sides
// identify a variant by its SKU: NKT-<id>-<size>.
const PRODUCTS = [
  {
    id: "plugH",
    title: "Sparkplugs hard",
    handle: "sparkplugs-hard",
    description: "Oversized Tee im Vintage-Look, 100 % Baumwolle.",
    sizes: SIZES,
  },
  {
    id: "plugS",
    title: "Sparkplugs soft",
    handle: "sparkplugs-soft",
    description: "Boxy Tee, 100 % gekämmte Baumwolle.",
    sizes: SIZES,
  },
  {
    id: "goth",
    title: "NOKTURN GOTH",
    handle: "nokturn-goth",
    description: "Oversized Tee im Vintage-Look, 100 % Baumwolle.",
    sizes: SIZES,
  },
  {
    id: "t13b",
    title: "13B TURBO Nostalgiacore",
    handle: "13b-turbo-nostalgiacore",
    description: "Boxy Tee, 100 % gekämmte Baumwolle.",
    sizes: ["XS", ...SIZES],
  },
  {
    id: "rotary",
    title: "rotary",
    handle: "rotary",
    description: "Boxy Tee, 100 % Baumwolle.",
    sizes: ["XS", ...SIZES],
  },
]
const PRICE = 40

export default async function initialDataSeed({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  )

  logger.info("Seeding Nokturn store...")
  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "Nokturn Webshop" }] },
  })

  const {
    result: [apiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        { title: "Nokturn Webshop", type: "publishable", created_by: "" },
      ],
    },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: apiKey.id, add: [salesChannel.id] },
  })

  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "Nokturn",
          supported_currencies: [{ currency_code: CURRENCY, is_default: true }],
          default_sales_channel_id: salesChannel.id,
        },
      ],
    },
  })

  // pp_system_default takes no money itself: the order is placed as unpaid and
  // the payment is captured by hand in the admin once the TWINT has arrived.
  await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Schweiz",
          currency_code: CURRENCY,
          countries: COUNTRIES,
          payment_providers: ["pp_system_default"],
        },
      ],
    },
  })
  await createTaxRegionsWorkflow(container).run({
    input: COUNTRIES.map((country_code) => ({
      country_code,
      provider_id: "tp_system",
    })),
  })

  const {
    result: [stockLocation],
  } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        { name: "Nokturn", address: { country_code: "CH", address_1: "" } },
      ],
    },
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  // Created by a migration script in core.
  const {
    data: [shippingProfile],
  } = await query.graph({ entity: "shipping_profile", fields: ["id"] })

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "Nokturn Versand",
    type: "shipping",
    service_zones: [
      {
        name: "Schweiz und Liechtenstein",
        geo_zones: COUNTRIES.map((country_code) => ({
          country_code,
          type: "country" as const,
        })),
      },
    ],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Postversand",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Post",
          description: "Versand per Post",
          code: "standard",
        },
        prices: [{ currency_code: CURRENCY, amount: SHIPPING_PRICE }],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  })
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [salesChannel.id] },
  })

  await createProductsWorkflow(container).run({
    input: {
      products: PRODUCTS.map((product) => ({
        title: product.title,
        handle: product.handle,
        description: product.description,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: shippingProfile.id,
        thumbnail: `${IMAGE_BASE}/${product.id}-1.webp`,
        images: [1, 2].map((n) => ({
          url: `${IMAGE_BASE}/${product.id}-${n}.webp`,
        })),
        options: [{ title: "Size", values: product.sizes }],
        variants: product.sizes.map((size) => ({
          title: size,
          sku: `NKT-${product.id}-${size}`,
          options: { Size: size },
          // Made to order, so there is no stock to count.
          manage_inventory: false,
          prices: [{ amount: PRICE, currency_code: CURRENCY }],
        })),
        sales_channels: [{ id: salesChannel.id }],
      })),
    },
  })
  logger.info("Finished seeding Nokturn store.")
}
