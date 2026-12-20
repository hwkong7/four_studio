BEGIN;

CREATE TABLE public.payment_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE RESTRICT,
    amount INTEGER NOT NULL CHECK (amount > 0),
    status TEXT DEFAULT 'PENDING' NOT NULL
        CHECK (status IN ('PENDING', 'CONFIRMING', 'PAID', 'FAILED', 'EXPIRED')),
    payment_key VARCHAR(200) UNIQUE,
    confirm_idempotency_key UUID DEFAULT gen_random_uuid() NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    approved_at TIMESTAMPTZ,

    CONSTRAINT payment_orders_expiration_check
        CHECK (expires_at > created_at),
    CONSTRAINT payment_orders_confirming_key_check
        CHECK (status <> 'CONFIRMING' OR payment_key IS NOT NULL),
    CONSTRAINT payment_orders_approval_check
        CHECK (
            (status = 'PAID' AND payment_key IS NOT NULL AND approved_at IS NOT NULL)
            OR (status <> 'PAID' AND approved_at IS NULL)
        ),
    CONSTRAINT payment_orders_entitlement_reference
        UNIQUE (id, user_id, collection_id)
);

CREATE UNIQUE INDEX payment_orders_one_open_or_paid_per_collection
    ON public.payment_orders (user_id, collection_id)
    WHERE status IN ('PENDING', 'CONFIRMING', 'PAID');

CREATE TABLE public.collection_entitlements (
    user_id UUID NOT NULL,
    collection_id UUID NOT NULL,
    order_id UUID NOT NULL UNIQUE,
    granted_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    PRIMARY KEY (user_id, collection_id),
    CONSTRAINT collection_entitlements_matching_order_fk
        FOREIGN KEY (order_id, user_id, collection_id)
        REFERENCES public.payment_orders (id, user_id, collection_id)
        ON DELETE CASCADE
);

ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_entitlements ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES
    ON TABLE public.payment_orders, public.collection_entitlements
    FROM PUBLIC, anon, authenticated;

COMMIT;
