import {Component, Input, OnInit} from '@angular/core';
import {FavoriteService} from "../../../shared/services/favorite.service";
import {FavoriteType} from "../../../../types/favorite.type";
import {DefaultResponseType} from "../../../../types/default-response.type";
import {environment} from "../../../../environments/environment";
import {CartType} from "../../../../types/cart.type";
import {CartService} from "../../../shared/services/cart.service";

@Component({
  selector: 'app-favorite',
  templateUrl: './favorite.component.html',
  styleUrls: ['./favorite.component.scss']
})
export class FavoriteComponent implements OnInit {
  products: FavoriteType[] = [];

  serverStaticPath = environment.serverStaticPath;
  cartDataResponse: CartType | null = null;
  count: number = 1;
  cart: CartType | null = null;

  constructor(private favoriteService: FavoriteService, private cartService: CartService) {
  }

  ngOnInit(): void {
    this.favoriteService.getFavorites()
      .subscribe((data: FavoriteType[] | DefaultResponseType) => {
        if ((data as DefaultResponseType).error !== undefined) {
          const error = (data as DefaultResponseType).message;
          throw new Error(error);
        }

        this.products = data as FavoriteType[];

        this.cartService.getCart()
          .subscribe((cartData: CartType | DefaultResponseType) => {
            if ((cartData as DefaultResponseType).error !== undefined) {
              throw new Error((cartData as DefaultResponseType).message);
            }
            this.cartDataResponse = cartData as CartType;
            if (this.cartDataResponse) {
              this.products.forEach(favoriteItem => {
                const productInCart = this.cartDataResponse?.items.find((item: { product: { id: string } }) => item.product.id === favoriteItem.id);
                if (productInCart) {
                  favoriteItem.countInCart = productInCart.quantity;
                }
              })
            }
          });
      });
  }

  removeFromFavorites(id: string) {
    this.favoriteService.removeFavorite(id)
      .subscribe((data: DefaultResponseType) => {
        if (data.error) {
          throw new Error(data.message);
        }
        this.products = this.products.filter(item => item.id !== id);
      })
  }

  addToCart(id: string): void {
    this.cartService.updateCart(id, 1)
      .subscribe((data: CartType | DefaultResponseType) => {
        if ((data as DefaultResponseType).error !== undefined) {
          throw new Error((data as DefaultResponseType).message);
        }
        const targetProduct = this.products.find(item => item.id === id);
        if (targetProduct) {
          targetProduct.countInCart = 1;
        }
      });
  }

  removeFromCart(id: string): void {
    this.cartService.updateCart(id, 0)
      .subscribe((data: CartType | DefaultResponseType) => {
        if ((data as DefaultResponseType).error !== undefined) {
          throw new Error((data as DefaultResponseType).message);
        }
        const targetProduct = this.products.find(item => item.id === id);
        if (targetProduct) {
          targetProduct.countInCart = 0;
        }
      });
  }

  updateCount(product: FavoriteType, value: number) {
    if (product.countInCart) {
      this.cartService.updateCart(product.id, value)
        .subscribe((data: CartType | DefaultResponseType) => {
          if ((data as DefaultResponseType).error !== undefined) {
            throw new Error((data as DefaultResponseType).message);
          }
          product.countInCart = value;
          if (this.cartDataResponse && this.cartDataResponse.items) {
            const itemInCart = this.cartDataResponse.items.find(
              item => item.product.id === product.id
            );

            if (itemInCart) {
              itemInCart.quantity = value;
            }
          }
        });
    }
  }

}
