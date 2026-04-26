erDiagram

    stores {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        varchar code UK
        enum storeType
    }

    product_variants {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        int productId FK
        varchar sku UK
        varchar barcode UK
        decimal costPrice
        decimal sellingPrice
        decimal compareAtPrice
        decimal weight
    }

    inventories {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        int storeId FK
        int variantId FK
        decimal qtyOnHand
        decimal qtyReserved
        decimal reorderLevel
    }

    stock_movements {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        int storeId FK
        int variantId FK
        enum movementType
        decimal quantity
        varchar referenceType
        int referenceId
        varchar remark
    }

    stock_transfers {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        varchar code UK
        int fromStoreId FK
        int toStoreId FK
        enum transferStatus
        timestamptz requestedAt
        timestamptz approvedAt
        timestamptz shippedAt
        timestamptz receivedAt
        varchar note
    }

    stock_transfer_items {
        int id PK
        enum status
        timestamptz createdAt
        timestamptz updatedAt
        timestamptz deletedAt

        int stockTransferId FK
        int variantId FK
        decimal quantity
        decimal receivedQuantity
        varchar note
    }

    stores ||--o{ inventories : keeps
    product_variants ||--o{ inventories : stocked_as

    stores ||--o{ stock_movements : records
    product_variants ||--o{ stock_movements : moved_as

    stores ||--o{ stock_transfers : source_store
    stores ||--o{ stock_transfers : destination_store
    stock_transfers ||--o{ stock_transfer_items : has
    product_variants ||--o{ stock_transfer_items : transferred_variant
