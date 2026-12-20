import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { calculateOrderPrice, DocumentItemInput } from '../../../../utils/pricing';

const stripe = new Stripe(process.env.STRIPE_PRIVATE || '');

export async function POST(req: Request) {
    try {
        const { cart, sessionId } = await req.json();

        if (!cart || !Array.isArray(cart) || cart.length === 0) {
            return NextResponse.json({ error: "Panier vide ou invalide" }, { status: 400 });
        }

        const cartData = cart[0];

        // Normalisation des documents de la commande (multi-documents ou legacy mono-document)
        let itemsInput: DocumentItemInput[];
        if (Array.isArray(cartData.items) && cartData.items.length > 0) {
            itemsInput = cartData.items.map((it: any) => ({
                id: it.id,
                documentType: it.documentType,
                numberOfPages: Number(it.numberOfPages) || 1,
            }));
        } else if (cart.length > 1) {
            itemsInput = cart.map((entry: any) => ({
                documentType: entry.documentType,
                numberOfPages: Number(entry.numberOfPages) || 1,
            }));
        } else {
            itemsInput = [
                {
                    documentType: cartData.documentType,
                    numberOfPages: Number(cartData.numberOfPages) || 1,
                },
            ];
        }

        // 🛡️ SÉCURITÉ SERVEUR : Recalcul strict et infalsifiable du montant officiel
        const breakdown = calculateOrderPrice({
            items: itemsInput,
            numberOfDocuments: Array.isArray(cartData.items) && cartData.items.length > 0
                ? cartData.items.length
                : Number(cartData.numberOfDocuments) || itemsInput.length,
            deliveryMethod: cartData.deliveryMethod,
            legalization: cartData.legalization,
            urgency: cartData.urgency
        });

        // Construction des line_items Stripe certifiés par le serveur (1 ligne par document)
        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = breakdown.items.map((docItem, idx) => {
            const prefix = breakdown.items.length > 1 ? `(${idx + 1}/${breakdown.items.length}) ` : '';
            return {
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: `${prefix}Traduction certifiée par un traducteur assermenté – ${docItem.documentName}`,
                        description: docItem.isFlatRate
                            ? `Forfait officiel (Arabe ⇄ Français)`
                            : `${docItem.numberOfPages} page(s) à ${docItem.unitPricePerPage} €/page (Arabe ⇄ Français)`
                    },
                    unit_amount: Math.round(docItem.translationPrice * 100)
                },
                quantity: 1
            };
        });

        // Ligne de livraison si payante
        if (breakdown.deliveryPrice > 0) {
            lineItems.push({
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: `Frais d'expédition – ${breakdown.deliveryName}`,
                        description: "Envoi postal sécurisé avec suivi"
                    },
                    unit_amount: Math.round(breakdown.deliveryPrice * 100)
                },
                quantity: 1
            });
        }

        // Ligne de légalisation si payante
        if (breakdown.legalizationPrice > 0) {
            lineItems.push({
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: `Formalités de légalisation – ${breakdown.legalizationName}`,
                        description: `Pour ${breakdown.numberOfDocuments} document(s)`
                    },
                    unit_amount: Math.round(breakdown.legalizationPrice * 100)
                },
                quantity: 1
            });
        }

        // Ligne d'urgence si sélectionnée
        if (breakdown.urgencyPrice > 0) {
            lineItems.push({
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: "Option Urgence Express",
                        description: "Traitement prioritaire le jour même (< 12h)"
                    },
                    unit_amount: Math.round(breakdown.urgencyPrice * 100)
                },
                quantity: 1
            });
        }

        // Respect strict de la limite Stripe de 500 caractères par clé de metadata sans jamais tronquer un JSON valide
        const compactItems: Array<{ t: string; p: number }> = [];
        for (const it of breakdown.items) {
            const candidate = JSON.stringify([...compactItems, { t: it.documentType, p: it.numberOfPages }]);
            if (candidate.length <= 500) {
                compactItems.push({ t: it.documentType, p: it.numberOfPages });
            }
        }
        const compactItemsJson = JSON.stringify(compactItems);

        let safeSummary = breakdown.documentSummary.slice(0, 120);
        let safeComment = (cartData.comment || '').slice(0, 100);
        const buildCartMeta = (summary: string, comment: string) =>
            JSON.stringify({
                numberOfPages: breakdown.numberOfPages,
                numberOfDocuments: breakdown.numberOfDocuments,
                deliveryMethod: breakdown.deliveryMethod,
                mailClient: (cartData.mailClient || '').slice(0, 100),
                legalization: breakdown.legalization,
                totalPrice: breakdown.totalPrice, // Montant certifié par le serveur
                documentType: breakdown.documentType,
                documentSummary: summary,
                urgency: breakdown.urgency,
                comment
            });

        let cartMetaJson = buildCartMeta(safeSummary, safeComment);
        if (cartMetaJson.length > 500) {
            safeComment = '';
            cartMetaJson = buildCartMeta(safeSummary, safeComment);
        }
        if (cartMetaJson.length > 500) {
            safeSummary = safeSummary.slice(0, 60);
            cartMetaJson = buildCartMeta(safeSummary, safeComment);
        }

        const metadata: Record<string, string> = {
            cart: cartMetaJson,
            items: compactItemsJson,
            timestamp: Date.now().toString(),
            clientSessionId: cartData.sessionId || sessionId || ''
        };

        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://traductionenarabe.fr';

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            customer_email: cartData.mailClient || undefined,
            line_items: lineItems,
            mode: 'payment',
            success_url: `${siteUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${siteUrl}/panier`,
            metadata: metadata,
            payment_intent_data: {
                metadata: metadata,
                description: `Traduction certifiée par un traducteur assermenté – ${safeSummary} (${breakdown.numberOfPages} p.) - ${cartData.mailClient || 'Client'}`
            }
        });

        return NextResponse.json({ id: session.id, url: session.url, verifiedTotal: breakdown.totalPrice });
    } catch (error: any) {
        console.error('Erreur lors de la création de la session Stripe:', error);
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
}
