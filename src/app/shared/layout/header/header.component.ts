import {Component, HostListener, Input, OnInit} from '@angular/core';
import {CategoryType} from "../../../../types/category.type";
import {AuthService} from "../../../core/auth/auth.service";
import {MatSnackBar} from "@angular/material/snack-bar";
import {DefaultResponseType} from "../../../../types/default-response.type";
import {HttpErrorResponse} from "@angular/common/http";
import {Router} from "@angular/router";
import {CategoryWithTypeType} from "../../../../types/category-with-type.type";
import {CartService} from "../../services/cart.service";
import {ProductService} from "../../services/product.service";
import {ProductType} from "../../../../types/product.type";
import {environment} from "../../../../environments/environment";
import {FormControl} from "@angular/forms";
import {debounceTime, switchMap} from "rxjs";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {

  isLogged: boolean = false;
  count: number = 0;
  @Input() categories: CategoryWithTypeType[] = [];
  products: ProductType[] = [];
  serverStaticPath = environment.serverStaticPath;
  showedSearch: boolean = false;
  searchField = new FormControl();

  constructor(private authService: AuthService, private _snackBar: MatSnackBar, private router: Router,
              private cartService: CartService, private productService: ProductService) {
    this.isLogged = this.authService.getIsLoggedIn();
  }

  ngOnInit(): void {
    this.searchField.valueChanges
      .pipe(
        debounceTime(500),
      )
      .subscribe((value) => {
        if (value && value.length > 2) {
          this.productService.searchProducts(value)
            .subscribe((data: ProductType[]) => {
              this.products = data;
              this.showedSearch = true;
            });
        } else {
          this.products = [];
        }
      })

    this.cartService.count$.subscribe((count: number) => {
      this.count = count;
    });

    this.authService.isLogged$
      .pipe(
        switchMap((isLogged: boolean) => {
          this.isLogged = isLogged;
          console.log(this.isLogged);
          return this.cartService.getCartCount();
        })
      )
      .subscribe({
        next: (data: { count: number } | DefaultResponseType) => {
          if ((data as DefaultResponseType).error !== undefined) {
            console.error((data as DefaultResponseType).message);
          }
        },
        error: (err) => {
          console.error('Ошибка при получении корзины:', err);
        }
      });

      // this.cartService.getCartCount()
      //   .subscribe
      //   ((data: { count: number } | DefaultResponseType) => {
      //     if ((data as DefaultResponseType).error !== undefined) {
      //       throw new Error((data as DefaultResponseType).message);
      //     }
      //     this.count = (data as { count: number }).count;
      //   })

      // this.cartService.count$
      //   .subscribe(count => {
      //     this.count = count;
      //   })


  }

  logout(): void {
    this.authService.logout()
      .subscribe({
        next: () => {
          this.doLogout();
        },
        error: () => {
          this.doLogout()
        }
      })
  }

  doLogout(): void {
    this.authService.removeTokens();
    this.authService.userId = null;
    this._snackBar.open("Вы успешно вышли из ситемы");
    this.router.navigate(['/']);
  }

  // changeSearchValue(newValue: string) {
  //   this.searchValue = newValue;
  //   if (this.searchValue && this.searchValue.length > 2) {
  //     this.productService.searchProducts(this.searchValue)
  //       .subscribe((data: ProductType[]) => {
  //         this.products = data;
  //         this.showedSearch = true;
  //       });
  //   } else {
  //     this.products = [];
  //   }
  // }

  selectProduct(url: string) {
    this.router.navigate(['/product/' + url]);
    this.searchField.setValue('');
    this.products = [];

  }

  @HostListener('document:click', ['$event'])
  click(event: Event) {
    if (this.showedSearch && (event.target as HTMLInputElement).className.indexOf('search-product') === -1) {
      this.showedSearch = false;
    }
  }

}
